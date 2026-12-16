// cmdRun's incremental review wiring (#122, part 2a-ii). With the switch off a code-reviewer run makes no review
// reads, adds nothing to run.json and sends the prompt without a previous-review package. With it on, the round is
// planned from the bot's record: an incremental package goes into the prompt, and run.json says what was decided.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cmdRun, roundRecordEffects } from '../cli.mjs';
import { buildRecord, parseRecord, pinHashes } from '../lib/review-round.mjs';

const BOT = 'cimmeria-factory[bot]';
const PR = 9;
const HEAD_A = 'a'.repeat(40);
const HEAD_B = 'b'.repeat(40);
const AT = '2026-12-16T10:00:00.000Z';
const F = (path, patch, sha) => ({ path, status: 'modified', sha, patch });
// docs/big.md is 40 lines and never changes: the size trigger compares the changed patches with the record's baseline,
// so a one-line follow-up on a small file stays under the share. docs/factory.md is already an area the record covers.
const BIG_DOC = Array.from({ length: 40 }, (_, i) => `+doc line ${i}`).join('\n');
const BASE = [F('factory/lib/a.mjs', '+const x = 1;', '1'.repeat(40)), F('docs/factory.md', '+new line', '3'.repeat(40)), F('docs/big.md', BIG_DOC, '4'.repeat(40))];
const CHANGED = [BASE[0], F('docs/factory.md', '+new line\n+a follow-up', '2'.repeat(40)), BASE[2]];
const EMPTY_THREADS = { repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false } } } } };
const reviewWake = { agent: 'code-reviewer', hop: 1, round: 1, subject: { type: 'pr', number: PR, headRef: 'factory/docs-x', headSha: HEAD_B } };
const RUN_ENV = ['CLAUDE_BIN', 'FACTORY_BOT_LOGIN', 'GH_TOKEN', 'GITHUB_API_URL', 'GITHUB_REPOSITORY', 'GITHUB_RUN_ID', 'GITHUB_STEP_SUMMARY'];

/** Runs `fn` with the environment set (undefined removes a variable), then restores it. Console output stays out of the test log. */
async function withEnv(env, fn) {
  const saved = Object.fromEntries(RUN_ENV.map((k) => [k, process.env[k]]));
  const savedErr = console.error;
  console.error = () => {};
  try {
    for (const k of RUN_ENV) {
      if (!(k in env)) continue;
      if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k];
    }
    return await fn();
  } finally {
    console.error = savedErr;
    for (const k of RUN_ENV) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
}

/** A `claude` stand-in: it keeps the prompt it was sent and exits non-zero, so the run ends as `failed` after run.json is written. */
function claudeShim(dir) {
  const bin = join(dir, 'claude');
  writeFileSync(bin, `#!/bin/sh\ncat > "${join(dir, 'prompt.txt')}"\nexit 99\n`);
  chmodSync(bin, 0o755);
  return bin;
}

/** A fake GitHub for a code-reviewer round on PR 9. Any unrouted read is a test error. */
function reviewGh({ comments = [], files = BASE, checks = { statuses: [] } } = {}) {
  const gh = { repo: 'SandboxServers/skid-patrol-2219', calls: [] };
  gh.req = async (method, path) => {
    gh.calls.push(`${method} ${path}`);
    if (/\/pulls\/9$/.test(path)) return { body: 'no linked issue', head: { ref: 'factory/docs-x', sha: HEAD_B } };
    if (/\/issues\/9$/.test(path)) return { labels: [] };
    if (path.includes('/compare/')) return { status: 'ahead' };
    if (path.includes('/commits/')) return checks;
    throw new Error(`unexpected ${method} ${path}`);
  };
  gh.paged = async (path) => {
    gh.calls.push(`PAGED ${path}`);
    if (/\/issues\/9\/comments/.test(path)) return comments;
    if (/\/pulls\/9\/files/.test(path)) return files.map((f) => ({ filename: f.path, status: f.status, sha: f.sha, patch: f.patch }));
    throw new Error(`unexpected paged ${path}`);
  };
  gh.gql = async (query, vars) => { gh.calls.push(`GQL ${vars?.number}`); return EMPTY_THREADS; };
  return gh;
}

/** The record a round-1 full review leaves, as a comment row the bot wrote. */
const recordRow = (files) => ({
  id: 41,
  user: { login: BOT },
  body: buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files, pins: pinHashes({}), at: AT }).marker,
});

/** Runs a code-reviewer wake with the given options. cmdRun ends in the shim's failure; that is expected. */
async function runReview(gh, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'review-run-'));
  const out = join(dir, 'result.json');
  await withEnv({ CLAUDE_BIN: claudeShim(dir), FACTORY_BOT_LOGIN: BOT, GH_TOKEN: 'test-token', GITHUB_API_URL: 'http://127.0.0.1:9', GITHUB_REPOSITORY: 'SandboxServers/skid-patrol-2219', GITHUB_RUN_ID: undefined, GITHUB_STEP_SUMMARY: undefined }, async () => {
    await cmdRun({ wake: reviewWake, out, 'transcript-dir': join(dir, 'transcript'), ...options }, { gh }).catch(() => {});
  });
  return {
    run: JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')),
    prompt: readFileSync(join(dir, 'prompt.txt'), 'utf8'),
  };
}

test('cmdRun with the switch off: no review reads, run.json records a full review with no decision, no previous-review package in the prompt', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run, prompt } = await runReview(gh, { incremental: false });
  assert.equal(gh.calls.some((c) => /\/compare\/|\/commits\/|^GQL/.test(c)), false, 'no compare, status or thread read: ' + gh.calls.join(' | '));
  assert.equal(run.review_mode, 'full');
  assert.equal(run.review_triggers, null, 'the decision never ran, so no triggers');
  assert.equal(run.review_changed, null);
  assert.equal(run.review_audit, null);
  assert.equal(prompt.includes('section="previous-review"'), false);
  assert.equal(run.outcome, 'failed', 'the shim ends the run, as the test intends');
});

test('cmdRun with the switch on and a clean change since the record: an incremental package in the prompt, and run.json says so', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run, prompt } = await runReview(gh, { incremental: true });
  assert.equal(run.review_mode, 'incremental');
  assert.deepEqual(run.review_triggers, []);
  assert.deepEqual(run.review_changed, ['docs/factory.md']);
  assert.equal(run.review_audit, false);
  assert.match(prompt, /<ctx-[A-Za-z0-9]+ section="previous-review">/);
  assert.match(prompt, /section="changed-files"/);
  assert.match(prompt, /### docs\/factory\.md/);
  assert.ok(gh.calls.some((c) => c.includes('/compare/')), 'the record commit is checked for ancestry');
  assert.ok(gh.calls.includes('GQL 9'), 'the open threads are read');
});

test('cmdRun with the switch on and no record: the round is full, with no package, and run.json says why', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [], files: CHANGED });
  const { run, prompt } = await runReview(gh, { incremental: 'true' });
  assert.equal(run.review_mode, 'full');
  assert.deepEqual(run.review_triggers.map((t) => t.trigger), ['no-record']);
  assert.deepEqual(run.review_changed, []);
  assert.equal(prompt.includes('section="previous-review"'), false);
});

test('cmdRun with no --incremental option follows the config switch (on): an incremental package', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run, prompt } = await runReview(gh);
  assert.equal(run.review_mode, 'incremental');
  assert.match(prompt, /section="previous-review"/);
});

test('cmdRun with --incremental false overrides a switch that is on: no review reads', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run, prompt } = await runReview(gh, { incremental: 'false' });
  assert.equal(gh.calls.some((c) => /\/compare\/|\/commits\/|^GQL/.test(c)), false);
  assert.equal(run.review_mode, 'full');
  assert.equal(run.review_triggers, null);
  assert.equal(prompt.includes('section="previous-review"'), false);
});

// roundRecordEffects (#122, part 2a-ii): the record a full code-reviewer review leaves on the PR, written by apply.
const APPLY_RESULT = { verdict: 'pass', summary_markdown: 'Looks right.', contract: [], comments: [] };
/** roundRecordEffects with the bot login pinned, so the record's author check does not depend on this machine. */
const roundEffects = (args) => withEnv({ FACTORY_BOT_LOGIN: BOT }, () => roundRecordEffects(args));

/** An apply-side outDir with a run.json (optional fields) and a pins.json the run wrote. */
function applyDir(runFields = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'review-apply-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'code-reviewer', ...runFields }));
  writeFileSync(join(dir, 'pins.json'), JSON.stringify({}));
  return dir;
}

test('roundRecordEffects: a full review with no record yet posts the record as a new comment on the PR', async () => {
  const gh = reviewGh({ comments: [], files: BASE });
  const effects = await roundEffects({ gh, agent: 'code-reviewer', w: reviewWake, result: APPLY_RESULT, outDir: applyDir() });
  assert.equal(effects.length, 1);
  assert.equal(effects[0].op, 'comment');
  assert.equal(effects[0].issue, PR);
  const rec = parseRecord(effects[0].body);
  assert.ok(rec, 'the body carries a valid record');
  assert.equal(rec.pr, PR);
  assert.equal(rec.head, HEAD_B);
  assert.equal(rec.mode, 'full');
  assert.equal(rec.verdict, 'pass');
});

test('roundRecordEffects: a later full review edits the bot record in place and never adds a second one', async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const effects = await roundEffects({ gh, agent: 'code-reviewer', w: reviewWake, result: APPLY_RESULT, outDir: applyDir({ review_mode: 'full' }) });
  assert.equal(effects.length, 1);
  assert.equal(effects[0].op, 'updateComment');
  assert.equal(effects[0].id, 41);
  assert.equal(parseRecord(effects[0].body).head, HEAD_B);
});

test('roundRecordEffects: an incremental round does not rewrite the record', async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const effects = await roundEffects({ gh, agent: 'code-reviewer', w: reviewWake, result: APPLY_RESULT, outDir: applyDir({ review_mode: 'incremental' }) });
  assert.deepEqual(effects, []);
  assert.deepEqual(gh.calls, [], 'no GitHub read either');
});

test('roundRecordEffects: other agents and non-PR subjects write no record', async () => {
  const gh = reviewGh({ comments: [], files: BASE });
  const outDir = applyDir();
  assert.deepEqual(await roundEffects({ gh, agent: 'implementer', w: reviewWake, result: APPLY_RESULT, outDir }), []);
  const issueWake = { ...reviewWake, subject: { type: 'issue', number: PR } };
  assert.deepEqual(await roundEffects({ gh, agent: 'code-reviewer', w: issueWake, result: APPLY_RESULT, outDir }), []);
  assert.deepEqual(gh.calls, []);
});

test('cmdRun with the switch on and a record forged by another author: the record is ignored, the round is full', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const forged = { ...recordRow(BASE), user: { login: 'mallory' } };
  const gh = reviewGh({ comments: [forged], files: CHANGED });
  const { run, prompt } = await runReview(gh, { incremental: true });
  assert.equal(run.review_mode, 'full');
  assert.deepEqual(run.review_triggers.map((t) => t.trigger), ['no-record']);
  assert.equal(prompt.includes('section="previous-review"'), false);
});

test('cmdRun with the switch on and a boundary path changed since the record: the round is full and says which trigger fired', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const files = [...CHANGED, F('.github/workflows/factory-review.yml', '+on: push', '5'.repeat(40))];
  const gh = reviewGh({ comments: [recordRow(BASE)], files });
  const { run, prompt } = await runReview(gh, { incremental: true });
  assert.equal(run.review_mode, 'full');
  assert.ok(run.review_triggers.some((t) => t.trigger === 'boundary'), JSON.stringify(run.review_triggers));
  assert.equal(prompt.includes('section="previous-review"'), false);
  assert.equal(prompt.includes('section="changed-files"'), false);
});

// The audit sample through cmdRun (#165): --audit-rate decides review_audit for an incremental round.
test('cmdRun with --audit-rate 1 and an incremental round: run.json has review_audit true', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run } = await runReview(gh, { incremental: true, 'audit-rate': '1' });
  assert.equal(run.review_mode, 'incremental');
  assert.equal(run.review_audit, true);
});

test('cmdRun with --audit-rate 0 and an incremental round: review_audit is false', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run } = await runReview(gh, { incremental: true, 'audit-rate': '0' });
  assert.equal(run.review_mode, 'incremental');
  assert.equal(run.review_audit, false);
});

test('cmdRun with an out-of-range --audit-rate falls back to the default rate (0): not audited', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const { run } = await runReview(gh, { incremental: true, 'audit-rate': '7' });
  assert.equal(run.review_audit, false);
});

test('cmdRun with --audit-rate 1 is never audited for a full round or with the switch off', { skip: process.platform === 'win32' && 'HOST: win32 shell shim cannot run; runs on Linux CI' }, async () => {
  const full = await runReview(reviewGh({ comments: [], files: CHANGED }), { incremental: true, 'audit-rate': '1' });
  assert.equal(full.run.review_mode, 'full');
  assert.notEqual(full.run.review_audit, true);
  const off = await runReview(reviewGh({ comments: [recordRow(BASE)], files: CHANGED }), { incremental: false, 'audit-rate': '1' });
  assert.equal(off.run.review_mode, 'full');
  assert.notEqual(off.run.review_audit, true);
});

test('cmdRun with --audit-rate 1 is not audited when the reviewer asked for a full review (review.rerun)', async () => {
  const gh = reviewGh({ comments: [recordRow(BASE)], files: CHANGED });
  const dir = mkdtempSync(join(tmpdir(), 'review-run-'));
  const out = join(dir, 'result.json');
  const wake = { ...reviewWake, data: { full_review: true, reason: 'needs the caller' } };
  await withEnv({ CLAUDE_BIN: claudeShim(dir), FACTORY_BOT_LOGIN: BOT, GH_TOKEN: 'test-token', GITHUB_API_URL: 'http://127.0.0.1:9', GITHUB_REPOSITORY: 'SandboxServers/skid-patrol-2219', GITHUB_RUN_ID: undefined, GITHUB_STEP_SUMMARY: undefined }, async () => {
    await cmdRun({ wake, out, 'transcript-dir': join(dir, 'transcript'), incremental: true, 'audit-rate': '1' }, { gh }).catch(() => {});
  });
  const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  assert.equal(run.review_mode, 'full');
  assert.notEqual(run.review_audit, true);
});
