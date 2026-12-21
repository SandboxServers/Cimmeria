import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdLabels } from '../../cimmeria/label-hold.mjs';

const EFFECTS = [{ op: 'comment' }, { op: 'addLabels', labels: ['x'] }, { op: 'removeLabel', label: 'y' }];
const TRIAGE = { mode: 'triage' };
const SHADOW = { mode: 'shadow' };

test('label hold: triage with FACTORY_TRIAGE_LABELS unset ("") keeps the comment and holds both label changes (D-FW49)', () => {
  const r = holdLabels(EFFECTS, TRIAGE, { FACTORY_TRIAGE_LABELS: '' });
  assert.deepEqual(r.effects, [{ op: 'comment' }]);
  assert.equal(r.held, 2);
});

test('label hold: triage with FACTORY_TRIAGE_LABELS=1 keeps all three effects', () => {
  const r = holdLabels(EFFECTS, TRIAGE, { FACTORY_TRIAGE_LABELS: '1' });
  assert.deepEqual(r.effects, EFFECTS);
  assert.equal(r.held, 0);
});

test('label hold: triage with the key absent from env keeps all three effects (tests, trace)', () => {
  const r = holdLabels(EFFECTS, TRIAGE, {});
  assert.deepEqual(r.effects, EFFECTS);
  assert.equal(r.held, 0);
});

test('label hold: shadow with FACTORY_TRIAGE_LABELS unset keeps all three effects', () => {
  const r = holdLabels(EFFECTS, SHADOW, { FACTORY_TRIAGE_LABELS: '' });
  assert.deepEqual(r.effects, EFFECTS);
  assert.equal(r.held, 0);
});
