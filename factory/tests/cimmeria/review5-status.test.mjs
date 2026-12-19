// AR5.12 (C37, FR-66, Borrow): the status block. The render is pure, its digest covers lines 2 to 6, and free text never
// reaches it. The reports are built from stopReport, so the closed sets are the ones the stop report writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { NEXT_TEXT, renderStatus, sameStatus, statusDigest } from '../../cimmeria/status-render.mjs';
import { RESUME_ACTIONS, stopReport } from '../../cimmeria/stop-report.mjs';

const A = stopReport({ outcome: 'completed' });
const B = stopReport({ outcome: 'agent_failed' });
const C = stopReport({ outcome: 'validation_failed' });
const O = { agent: 'triage' };
const SOURCE = readFileSync(new URL('../../cimmeria/status-render.mjs', import.meta.url), 'utf8');

test('AR5.12 the first line carries the marker and a digest of the rest', () => {
  const { body, digest } = renderStatus(A, O);
  const lines = body.split('\n');
  assert.equal(lines.length, 6);
  assert.match(lines[0], /^<!-- cimmeria-factory:status v=1 digest=[0-9a-f]{16} -->$/);
  const expected = createHash('sha256').update(lines.slice(1).join('\n')).digest('hex').slice(0, 16);
  assert.equal(digest, expected);
  assert.equal(lines[0], `<!-- cimmeria-factory:status v=1 digest=${expected} -->`);
  assert.equal(lines[1], '**Factory triage: finished**');
  assert.equal(statusDigest(body), expected);
});

test('AR5.12 a changed report changes the digest', () => {
  // B and C are both stopped, so line 2 is the same for both; only the rest of the status tells them apart.
  assert.notEqual(renderStatus(B, O).digest, renderStatus(C, O).digest);
  assert.equal(renderStatus(A, O).digest, renderStatus(A, O).digest);
});

test('AR5.12 an unchanged status is not rewritten', () => {
  assert.equal(sameStatus(renderStatus(A, O).body, renderStatus(A, O)), true);
  assert.equal(sameStatus(renderStatus(A, O).body, renderStatus(B, O)), false);
  assert.equal(sameStatus('**Factory triage: finished**\nWhat: completed', renderStatus(A, O)), false);
});

test('AR5.12 free text never reaches the status', () => {
  const token = ['ghp', 'A'.repeat(36)].join('_');
  const report = { ...C, why: `${token} @fixture-outsider`, evidence: [`leaked ${token}`] };
  const { body } = renderStatus(report, O);
  assert.equal(body.includes(token), false);
  assert.equal(body.includes('@fixture-outsider'), false);
  assert.equal(body.includes('leaked'), false);
});

test('AR5.12 a value outside its closed set throws', () => {
  assert.throws(() => renderStatus({ ...A, where: 'nowhere' }, O), TypeError);
  assert.throws(() => renderStatus({ ...A, resume: 'later' }, O), TypeError);
  assert.throws(() => renderStatus({ ...A, what: 'Done!' }, O), TypeError);
  assert.throws(() => renderStatus({ ...A, success: 'yes' }, O), TypeError);
  assert.throws(() => renderStatus(A, { agent: 'Triage' }), TypeError);
});

test('AR5.12 every resume action has a fixed next step, and the module is pure', () => {
  assert.deepEqual(Object.keys(NEXT_TEXT).sort(), [...RESUME_ACTIONS].sort());
  for (const word of ['node:fs', 'node:child_process', 'fetch(', 'FACTORY_NOW', 'Date.now']) {
    assert.equal(SOURCE.includes(word), false, word);
  }
});

test('AR5.12 lines 3 to 6 carry what, where, the fixed next step and the model-call flag; the marker is read on line 1 only', () => {
  assert.equal(renderStatus(A, O).body, [
    '<!-- cimmeria-factory:status v=1 digest=6a86c28ab1ef5b92 -->',
    '**Factory triage: finished**', 'What: completed', 'Where: finalize', 'Next: Nothing to do.', 'Model call to resume: no',
  ].join('\n'));
  assert.equal(renderStatus(B, O).body, [
    '<!-- cimmeria-factory:status v=1 digest=fbde1ef051a12410 -->',
    '**Factory triage: stopped**', 'What: agent_failed', 'Where: model',
    'Next: A person re-applies the opt-in label to run it again.', 'Model call to resume: yes',
  ].join('\n'));
  assert.equal(statusDigest(`extra\n${renderStatus(A, O).body}`), null);
  assert.throws(() => renderStatus({ ...A, modelCall: 'no' }, O), TypeError);
});
