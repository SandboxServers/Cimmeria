// The effects split (L2): effects.mjs binds the names it uses from effects-common.mjs, and the
// re-exports resolve. Reverting the import line in factory/lib/effects.mjs fails cases a-c with a
// ReferenceError; restoring IMPLEMENTER_FOR to its re-export fails case d.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planEffects } from '../../lib/effects.mjs';
import * as e from '../../lib/effects.mjs';
import * as c from '../../lib/effects-common.mjs';

const ctx = { subject: { type: 'issue', number: 5 }, hop: 1, issue: { number: 5 }, defaultBranch: 'main' };

test('spec-writer uses IMPLEMENTER_FOR for a systems brief', () => {
  // Fails with a ReferenceError if IMPLEMENTER_FOR is not bound in effects.mjs.
  const fx = planEffects('spec-writer', { status: 'ready', kind: 'systems', brief_markdown: 'b', open_questions: [] }, ctx);
  assert.match(fx[0].body, /cpp-implementer/);
});

test('spec-writer uses IMPLEMENTER_FOR for a content brief', () => {
  // Fails with a ReferenceError if IMPLEMENTER_FOR is not bound in effects.mjs.
  const fx = planEffects('spec-writer', { status: 'ready', kind: 'content', brief_markdown: 'b', open_questions: [] }, ctx);
  assert.match(fx[0].body, /content-builder/);
});

test('content-builder with lore assets records a lore dependency', () => {
  // Fails with a ReferenceError if loreRecord is not bound in effects.mjs.
  const fx = planEffects('content-builder', { status: 'ready', branch: 'factory/x', title: 't', body_markdown: 'b', summary_markdown: 's', lore_assets: ['a.uasset'] }, ctx);
  const pr = fx.find((x) => x.op === 'createPr');
  assert.equal(pr.dependency.kind, 'lore');
});

test('the moved names are the common module exports, and IMPLEMENTER_FOR is not re-exported', () => {
  // Fails if effects.mjs re-exports IMPLEMENTER_FOR, which the donor never exported.
  assert.equal(e.pushPlan, c.pushPlan);
  assert.equal(e.IMPLEMENTERS, c.IMPLEMENTERS);
  assert.equal('IMPLEMENTER_FOR' in e, false);
});
