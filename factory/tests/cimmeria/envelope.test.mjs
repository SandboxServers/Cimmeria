// W4-01 (D-FW50, E-R2-3): a `claude -p` result whose envelope is not clean is refused before finishRun reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkEnvelope, envelopeRefusal } from '../../cimmeria/envelope.mjs';
import { setModelExecutor, spawnModel } from '../../cimmeria/executor.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const fakeModel = resolve(root, 'factory/cimmeria/fake-model.mjs');

const clean = { type: 'result', subtype: 'success', is_error: false, structured_output: { a: 1 } };
const json = (x) => JSON.stringify(x);

test('envelopeRefusal: a clean array ending in a result is not refused', () => {
  assert.equal(envelopeRefusal(json([{ type: 'system' }, clean])), null);
});

test('envelopeRefusal: is_error true is refused', () => {
  assert.equal(envelopeRefusal(json([{ type: 'system' }, { ...clean, is_error: true }])), 'is_error is true');
});

test('envelopeRefusal: a non-success subtype is refused and names it', () => {
  const why = envelopeRefusal(json([{ ...clean, subtype: 'error_max_turns' }]));
  assert.ok(why.includes('error_max_turns'), why);
});

test('envelopeRefusal: permission denials are counted and refused', () => {
  assert.equal(envelopeRefusal(json({ ...clean, permission_denials: [{ tool_name: 'Bash' }] })), '1 permission denial(s)');
});

test('envelopeRefusal: a result with no structured_output is refused', () => {
  assert.equal(envelopeRefusal(json({ type: 'result', subtype: 'success', is_error: false })), 'no structured_output');
});

test('envelopeRefusal: an array with no result message is refused', () => {
  assert.equal(envelopeRefusal('[{"type":"system"}]'), 'no result message');
});

test('envelopeRefusal: text that is not JSON, and empty output, are left to finishRun', () => {
  assert.equal(envelopeRefusal('not json'), null);
  assert.equal(envelopeRefusal(''), null);
});

test('envelopeRefusal: the fake model line is a clean result', () => {
  const r = spawnSync(process.execPath, [fakeModel], { input: '', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(envelopeRefusal(r.stdout), null);
});

test('checkEnvelope: exit 0 with an is_error envelope comes back as exit 1 with the reason', () => {
  const r = checkEnvelope({ status: 0, stdout: json([{ ...clean, is_error: true }]), stderr: '' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /result envelope: is_error/);
});

test('checkEnvelope: a non-zero exit comes back unchanged', () => {
  const r = { status: 2, stdout: json([{ ...clean, is_error: true }]), stderr: 'boom' };
  assert.equal(checkEnvelope(r), r);
});

test('checkEnvelope: an error result comes back unchanged', () => {
  const r = { error: new Error('spawn failed') };
  assert.equal(checkEnvelope(r), r);
});

// The real launch path: a stub stands in for `claude -p` and prints the envelope under test.
test('spawnModel: a stub whose result is_error is refused, and a clean stub passes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'envelope-'));
  let stubPath = '';
  const prev = setModelExecutor((key, args, opts, launch) => launch(args, opts, { bin: process.execPath, args: [stubPath] }));
  try {
    stubPath = join(dir, 'bad.mjs');
    writeFileSync(stubPath, `process.stdout.write(${json(json([{ type: 'system' }, { ...clean, is_error: true, structured_output: {} }]))});\n`);
    const bad = spawnModel('k', [], { encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /result envelope/);

    stubPath = join(dir, 'good.mjs');
    writeFileSync(stubPath, `process.stdout.write(${json(json([{ type: 'system' }, clean]))});\n`);
    const good = spawnModel('k', [], { encoding: 'utf8' });
    assert.equal(good.status, 0);
  } finally {
    setModelExecutor(prev);
    rmSync(dir, { recursive: true, force: true });
  }
});

// R4-05: a coding run may keep a result whose only refusal is a permission denial; every other refusal still applies.
const denied = { ...clean, permission_denials: [{ tool_name: 'Bash' }] };

test('envelopeRefusal: one permission denial is refused by default and accepted with allowDenials', () => {
  assert.equal(envelopeRefusal(json([{ type: 'system' }, denied])), '1 permission denial(s)');
  assert.equal(envelopeRefusal(json([{ type: 'system' }, denied]), { allowDenials: true }), null);
});

test('envelopeRefusal: with allowDenials, the other refusals still refuse', () => {
  const opts = { allowDenials: true };
  assert.equal(envelopeRefusal(json([{ type: 'system' }, { ...denied, is_error: true }]), opts), 'is_error is true');
  assert.match(envelopeRefusal(json([{ type: 'system' }, { ...denied, subtype: 'error_max_turns' }]), opts), /^subtype /);
  assert.equal(envelopeRefusal(json({ ...denied, structured_output: undefined }), opts), 'no structured_output');
  assert.equal(envelopeRefusal(json([{ type: 'system' }]), opts), 'no result message');
});

// The real launch path with the option: a stub prints a success result with one denial.
test('spawnModel: a stub with one permission denial is refused by default and passes with allowDenials', () => {
  const dir = mkdtempSync(join(tmpdir(), 'envelope-denied-'));
  const stubPath = join(dir, 'denied.mjs');
  writeFileSync(stubPath, `process.stdout.write(${json(json([{ type: 'system' }, denied]))});\n`);
  const prev = setModelExecutor((key, args, opts, launch) => launch(args, opts, { bin: process.execPath, args: [stubPath] }));
  try {
    assert.equal(spawnModel('k', [], { encoding: 'utf8' }).status, 1);
    assert.equal(spawnModel('k', [], { encoding: 'utf8', allowDenials: true }).status, 0);
  } finally {
    setModelExecutor(prev);
    rmSync(dir, { recursive: true, force: true });
  }
});
