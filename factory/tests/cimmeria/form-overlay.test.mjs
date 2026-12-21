// Factory issue templates (IT-13b): tests for the form overlay on the triage result (design § 2.7, D-IT17).
// Invented logins and the fixture repo only. Nothing here reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlayResult } from '../../cimmeria/form-overlay.mjs';

const TRIAGE = { kind: 'bug', labels: [], duplicate_of: null, needs_spec: false, summary: 'A cooldown timer.' };
const bugGaps = { form: 'bug', mode: 'soft', kind: 'bug', gaps: [{ key: 'repro', why: 'absent' }] };
const freeform = { form: 'freeform', mode: 'soft', kind: null, gaps: [{ key: 'template', why: 'absent' }] };
const packet = { form: 'packet', mode: 'strict', kind: 'chore', gaps: [] };

test('a bug form with a gap needs a spec, whatever the triage said', () => {
  const out = overlayResult('triage', TRIAGE, { form: bugGaps }, () => {});
  assert.equal(out.needs_spec, true);
  assert.equal(out.kind, 'bug');
});

test('a strict packet form sets the kind and logs the change', () => {
  const lines = [];
  const result = { ...TRIAGE, kind: 'systems' };
  const out = overlayResult('triage', result, { form: packet }, (line) => lines.push(line));
  assert.equal(out.kind, 'chore');
  assert.deepEqual(lines, ['factory form: kind systems -> chore']);
});

test('a freeform issue (gaps only the template) comes back unchanged', () => {
  const result = { ...TRIAGE };
  const lines = [];
  const out = overlayResult('triage', result, { form: freeform }, (line) => lines.push(line));
  assert.deepEqual(out, TRIAGE);
  assert.deepEqual(lines, []);
});

test('a non-triage agent gets the same object back', () => {
  const result = { ...TRIAGE, kind: 'systems' };
  assert.equal(overlayResult('spec-writer', result, { form: packet }, () => {}), result);
  assert.equal(overlayResult('apply', result, { form: bugGaps }, () => {}), result);
});

test('the input is not mutated', () => {
  const result = { ...TRIAGE, kind: 'systems' };
  const copy = structuredClone(result);
  const out = overlayResult('triage', result, { form: packet }, () => {});
  assert.notEqual(out, result);
  assert.deepEqual(result, copy);
});

test('no form on the subject returns the result itself', () => {
  const result = { ...TRIAGE };
  assert.equal(overlayResult('triage', result, {}, () => {}), result);
  assert.equal(overlayResult('triage', result, undefined, () => {}), result);
});

test('a strict form that shows no kind keeps the triage kind and says so', () => {
  const lines = [];
  const result = { ...TRIAGE, kind: 'systems' };
  assert.equal(overlayResult('triage', result, { form: { ...packet, kind: null } }, (line) => lines.push(line)), result);
  assert.deepEqual(lines, ['factory form: kind systems kept, the packet form does not start the body']);
});
