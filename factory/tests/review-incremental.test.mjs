// Incremental review, part 2b (#122): an incremental round closes threads only on the code it saw, every other thread
// keeps its status, and a clean incremental pass cannot clear a thread the round did not check. Pure logic and the
// run.json scope are tested directly; no GitHub call is made.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeThread } from '../lib/threads.mjs';
import { planEffects } from '../lib/effects.mjs';
import { reviewScope } from '../cli.mjs';
import { factoryBotLogin } from '../lib/config.mjs';

delete process.env.GITHUB_STEP_SUMMARY;

const BOT = factoryBotLogin();
const BOT_GQL = BOT.replace(/\[bot\]$/, '');
const FINDING = '**Blocking:** Missing null check on the spawn result.\n\n<!-- cimmeria-factory:finding agent=code-reviewer lenses=bugs -->';

/** A factory-opened, open, blocking thread on `path`. */
function openThread(id, path, body = FINDING) {
  return normalizeThread({
    id, isResolved: false, isOutdated: false, path, line: 12, originalLine: 12, startLine: null, originalStartLine: null,
    comments: { nodes: [{ databaseId: 1, author: { login: BOT_GQL }, authorAssociation: 'NONE', body, createdAt: '2026-01-01T00:00:00Z', commit: { oid: 'abc123' } }] },
  }, BOT);
}

const review = (over = {}) => ({ verdict: 'changes', summary_markdown: 's', contract: [], comments: [], thread_resolutions: [], ...over });
const ctxWith = (threads, extra = {}) => ({
  hop: 2, round: 1, subject: { type: 'pr', number: 9, headRef: 'factory/issue-54', headSha: 'sha9', autofix: true }, threads, ...extra,
});
const incremental = (changed) => ({ mode: 'incremental', changed });

test('an incremental round closes a thread on a changed file', () => {
  const ctx = ctxWith([openThread('T1', 'src/a.mjs')], { review: incremental(['src/a.mjs']) });
  const fx = planEffects('code-reviewer', review({ verdict: 'pass', thread_resolutions: [{ thread_id: 'T1', status: 'fixed', evidence: 'Null check at line 12.' }] }), ctx);
  assert.equal(fx.find((f) => f.op === 'resolveThread')?.threadId, 'T1');
  assert.equal(fx.find((f) => f.op === 'review').event, 'COMMENT');
});

test('an incremental round leaves a thread on an unchanged file as it was: no close, no reply', () => {
  const ctx = ctxWith([openThread('T1', 'src/b.mjs')], { review: incremental(['src/a.mjs']) });
  const fx = planEffects('code-reviewer', review({ thread_resolutions: [{ thread_id: 'T1', status: 'fixed', evidence: 'Looks fixed.' }] }), ctx);
  assert.equal(fx.some((f) => f.op === 'resolveThread'), false);
  assert.equal(fx.some((f) => f.op === 'replyThread'), false);
  assert.equal(fx.some((f) => f.op === 'note' && /cannot close/.test(f.message)), false, 'kept is not a rejection');
  const summary = fx.find((f) => f.op === 'review').body;
  assert.match(summary, /1 left as they were \(code not changed this round\)/);
});

test('a clean incremental pass cannot clear an open blocking thread on a file the round did not see', () => {
  const ctx = ctxWith([openThread('T1', 'src/b.mjs')], { review: incremental(['src/a.mjs']) });
  const fx = planEffects('code-reviewer', review({ verdict: 'pass' }), ctx);
  assert.equal(fx.find((f) => f.op === 'review').event, 'REQUEST_CHANGES', 'the open blocking thread still holds the verdict');
  assert.equal(fx.find((f) => f.op === 'status').state, 'failure');
  assert.equal(fx.some((f) => f.op === 'resolveThread'), false);
  assert.equal(fx.some((f) => f.op === 'dismissReviews'), false);
});

test('a full round (no scope) closes a thread on any file, as before', () => {
  const ctx = ctxWith([openThread('T1', 'src/b.mjs')]);
  const fx = planEffects('code-reviewer', review({ verdict: 'pass', thread_resolutions: [{ thread_id: 'T1', status: 'fixed', evidence: 'Fixed.' }] }), ctx);
  assert.equal(fx.find((f) => f.op === 'resolveThread')?.threadId, 'T1');
});

test('an incremental round still refuses a thread the reviewer did not open', () => {
  const human = normalizeThread({
    id: 'H1', isResolved: false, isOutdated: false, path: 'src/a.mjs', line: 12, originalLine: 12, startLine: null, originalStartLine: null,
    comments: { nodes: [{ databaseId: 2, author: { login: 'fixture-maintainer' }, authorAssociation: 'OWNER', body: 'Please rename this.', createdAt: '2026-01-01T00:00:00Z', commit: { oid: 'abc' } }] },
  }, BOT);
  const ctx = ctxWith([human], { review: incremental(['src/a.mjs']) });
  const fx = planEffects('code-reviewer', review({ thread_resolutions: [{ thread_id: 'H1', status: 'fixed', evidence: 'x' }] }), ctx);
  assert.equal(fx.some((f) => f.op === 'resolveThread'), false);
  assert.equal(fx.filter((f) => f.op === 'note' && /cannot close thread/.test(f.message)).length, 1);
});

test('reviewScope reads the round from run.json: an incremental round carries its changed files, a full one has none', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scope-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ review_mode: 'incremental', review_changed: ['src/a.mjs'] }));
  assert.deepEqual(reviewScope(dir), { mode: 'incremental', changed: ['src/a.mjs'] });

  const full = mkdtempSync(join(tmpdir(), 'scope-'));
  writeFileSync(join(full, 'run.json'), JSON.stringify({ review_mode: 'full', review_changed: [] }));
  assert.equal(reviewScope(full), undefined);

  const none = mkdtempSync(join(tmpdir(), 'scope-'));
  assert.equal(reviewScope(none), undefined, 'no run.json means no scope');
});
