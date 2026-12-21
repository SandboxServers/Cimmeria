// Next-step text outside pilot (R3F-01, D-FW66): shadow and triage offer only what those modes do.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planEffects, stopEffects } from '../../lib/effects.mjs';
import { LABELS } from '../../lib/config.mjs';

const CTX = { hop: 1, round: 0, subject: { type: 'issue', number: 9 } };
const result = (needsSpec) => ({ kind: 'bug', summary: 's', labels: [], needs_spec: needsSpec });
const triageComment = (fx) => fx.find((e) => e.op === 'comment' && /\*\*Triage:/.test(e.body));
const stopComment = (fx) => fx.find((e) => e.op === 'comment' && /Stopped before starting/.test(e.body));
const DONOR_BRIEF = /spec-writer writes the design brief next/;

/** withMode: runs fn with FACTORY_MODE set to `mode` (unset when undefined), then restores the old value. */
function withMode(mode, fn) {
  const saved = process.env.FACTORY_MODE;
  try {
    if (mode === undefined) delete process.env.FACTORY_MODE;
    else process.env.FACTORY_MODE = mode;
    return fn();
  } finally {
    if (saved === undefined) delete process.env.FACTORY_MODE;
    else process.env.FACTORY_MODE = saved;
  }
}

test('triage footer in shadow and triage offers no spec-writer, needs-spec or automatic step', () => {
  for (const mode of ['shadow', 'triage']) {
    for (const needsSpec of [true, false]) {
      const body = withMode(mode, () => triageComment(planEffects('triage', result(needsSpec), CTX)).body);
      assert.doesNotMatch(body, /spec-writer|needs-spec|Automatic:/, `${mode} needs_spec=${needsSpec}`);
      assert.match(body, /only triages for now/, `${mode} needs_spec=${needsSpec}`);
    }
  }
});

test('triage keeps the needs-spec label in triage mode when a brief is requested', () => {
  const fx = withMode('triage', () => planEffects('triage', result(true), CTX));
  const labels = fx.filter((e) => e.op === 'addLabels').flatMap((e) => e.labels);
  assert.ok(labels.includes(LABELS.needsSpec));
});

test('stop notice in triage names factory:opt-in and does not offer the blocker label', () => {
  const fx = withMode('triage', () => stopEffects('triage', { reason: 'x' }, CTX));
  const body = stopComment(fx).body;
  assert.match(body, /Needs you:/);
  assert.match(body, /factory:opt-in/);
  assert.ok(!body.includes(LABELS.blocker));
});

test('with FACTORY_MODE unset the donor texts are unchanged', () => {
  withMode(undefined, () => {
    assert.match(triageComment(planEffects('triage', result(true), CTX)).body, DONOR_BRIEF);
    assert.ok(stopComment(stopEffects('triage', { reason: 'x' }, CTX)).body.includes(LABELS.blocker));
  });
});

test('ctx.mode pilot wins over FACTORY_MODE=triage and the donor text comes back', () => {
  withMode('triage', () => {
    const pilot = { ...CTX, mode: 'pilot' };
    assert.match(triageComment(planEffects('triage', result(true), pilot)).body, DONOR_BRIEF);
    assert.ok(stopComment(stopEffects('triage', { reason: 'x' }, pilot)).body.includes(LABELS.blocker));
  });
});
