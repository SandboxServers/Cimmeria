// The inference handoff check (FW-02): each rule has a case that fails when its check is removed. Temp directories
// only; the symlink case is skipped where the platform will not make one.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkHandoff, HANDOFF_MAX_BYTES } from '../../cimmeria/handoff.mjs';

// A schema-valid triage result, the shape factory-3.test.mjs plans effects from.
const VALID = { kind: 'story', labels: ['kind:systems', 'area:story'], needs_spec: true, duplicate_of: null, summary: 's' };
// Built at run time so this file holds no credential-shaped literal.
const GH_TOKEN_SHAPE = `gh${'s'}_${'a'.repeat(30)}`;

/** A fresh handoff directory holding a valid result.json and run.json; the test's cleanup removes it. */
function handoff(t, { result = VALID, files = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'fw02-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'result.json'), typeof result === 'string' ? result : JSON.stringify(result, null, 2));
  writeFileSync(join(dir, 'run.json'), '{"agent":"triage"}\n');
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

test('a valid triage handoff passes and returns the parsed result', (t) => {
  const r = checkHandoff(handoff(t), 'triage');
  assert.equal(r.ok, true);
  assert.deepEqual(r.result, VALID);
});

test('an extra file with an unknown name is an error that names it', (t) => {
  const r = checkHandoff(handoff(t, { files: { 'notes.txt': 'x' } }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('notes.txt') && e.includes('unknown file name')), r.errors.join('\n'));
});

test('a subdirectory in the handoff is an error that names it', (t) => {
  const dir = handoff(t);
  mkdirSync(join(dir, 'transcript'));
  const r = checkHandoff(dir, 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('transcript') && e.includes('not allowed')), r.errors.join('\n'));
});

test('a file over HANDOFF_MAX_BYTES is an error that names it', (t) => {
  const r = checkHandoff(handoff(t, { files: { 'run.json': 'x'.repeat(HANDOFF_MAX_BYTES + 1) } }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('run.json') && e.includes('larger than')), r.errors.join('\n'));
});

test('a result.json that is not JSON fails', (t) => {
  const r = checkHandoff(handoff(t, { result: '{ not json' }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('result.json: not valid JSON'), r.errors.join('\n'));
});

test('a result.json that fails the triage schema fails with the field', (t) => {
  const r = checkHandoff(handoff(t, { result: { ...VALID, kind: 'bogus' } }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.startsWith('result.json $.kind')), r.errors.join('\n'));
});

test('a missing result.json fails', (t) => {
  const dir = handoff(t);
  rmSync(join(dir, 'result.json'));
  const r = checkHandoff(dir, 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('result.json: missing'), r.errors.join('\n'));
});

test('a credential-shaped string in run.json fails with the pattern index and never the text', (t) => {
  const r = checkHandoff(handoff(t, { files: { 'run.json': `{"note":"${GH_TOKEN_SHAPE}"}` } }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('run.json: matches credential pattern 1'), r.errors.join('\n'));
  assert.ok(!r.errors.join('\n').includes(GH_TOKEN_SHAPE));
});

for (const [i, text] of [[0, 'sk-' + 'ant-' + 'a'.repeat(12)], [2, 'github' + '_pat_' + 'a'.repeat(25)], [3, '-----BEGIN ' + 'RSA PRIVATE KEY-----']]) {
  test(`credential pattern ${i} in result.json-adjacent run.json fails`, (t) => {
    const r = checkHandoff(handoff(t, { files: { 'run.json': JSON.stringify({ note: text }) } }), 'triage');
    assert.equal(r.ok, false);
    assert.ok(r.errors.includes(`run.json: matches credential pattern ${i}`), r.errors.join('\n'));
    assert.ok(!r.errors.join('\n').includes(text));
  });
}

/** A handoff directory for a stop: stop.json holds `text` and no result.json is written. */
function stopHandoff(t, text) {
  const dir = handoff(t);
  rmSync(join(dir, 'result.json'));
  writeFileSync(join(dir, 'stop.json'), text);
  return dir;
}

test('a deferred stop with run.json passes and returns the parsed stop', (t) => {
  const r = checkHandoff(stopHandoff(t, '{"reason":"deferred: PAUSED x"}\n'), 'triage');
  assert.equal(r.ok, true, r.errors?.join('\n'));
  assert.equal(r.stop.reason, 'deferred: PAUSED x');
  assert.equal(r.result, undefined);
});

test('a stop whose reason is not a string fails', (t) => {
  const r = checkHandoff(stopHandoff(t, '{"reason":3}'), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('stop.json: no string reason'), r.errors.join('\n'));
});

test('a stop whose reason is empty fails', (t) => {
  const r = checkHandoff(stopHandoff(t, '{"reason":""}'), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('stop.json: no string reason'), r.errors.join('\n'));
});

test('a stop.json that is not JSON fails', (t) => {
  const r = checkHandoff(stopHandoff(t, '{ not json'), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('stop.json: not valid JSON'), r.errors.join('\n'));
});

test('a result.json and a stop.json together fail', (t) => {
  const dir = handoff(t);
  writeFileSync(join(dir, 'stop.json'), '{"reason":"deferred: PAUSED x"}');
  const r = checkHandoff(dir, 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('result.json and stop.json: both present'), r.errors.join('\n'));
});

test('a credential-shaped run.json with a glued prefix fails under pattern 1', (t) => {
  const text = `x_${GH_TOKEN_SHAPE}`;
  const r = checkHandoff(handoff(t, { files: { 'run.json': `{"note":"${text}"}` } }), 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.includes('run.json: matches credential pattern 1'), r.errors.join('\n'));
  assert.ok(!r.errors.join('\n').includes(text));
});

test('an agent other than triage is refused', (t) => {
  const r = checkHandoff(handoff(t), 'pilot');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('unsupported agent')), r.errors.join('\n'));
});

test('a symbolic link in the handoff is an error that names it', (t) => {
  const dir = handoff(t);
  try { symlinkSync(join(dir, 'run.json'), join(dir, 'link.json')); }
  catch (e) { if (e.code === 'EPERM') return t.skip('symlinks need a privilege on this platform'); throw e; }
  const r = checkHandoff(dir, 'triage');
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('link.json') && e.includes('symbolic link')), r.errors.join('\n'));
});
