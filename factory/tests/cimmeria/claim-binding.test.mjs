// D-FW60: the claim job's second admission must match the one the dispatcher ran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindingRefusal } from '../../cimmeria/claim-binding.mjs';

const subject = { type: 'issue', number: 7, generation: { id: 11, actor: 'a' }, approval: { inputHash: 'aaaaaaaaaaaaaaaa' } };
const wake = (s) => JSON.stringify([{ agent: 'triage', subject: s }]);
const STALE = { code: 'STALE_APPROVAL', reason: 'approval generation changed after admission' };
const MISSING = { code: 'STALE_APPROVAL', reason: 'admission wake missing' };

test('a matching wake gives null', () => {
  assert.equal(bindingRefusal(wake(subject), subject), null);
});

test('another generation id, input hash or issue number is refused', () => {
  assert.deepEqual(bindingRefusal(wake({ ...subject, generation: { id: 12 } }), subject), STALE);
  assert.deepEqual(bindingRefusal(wake({ ...subject, approval: { inputHash: 'bbbbbbbbbbbbbbbb' } }), subject), STALE);
  assert.deepEqual(bindingRefusal(wake({ ...subject, number: 8 }), subject), MISSING);
});

test('an absent, unreadable, empty or non-array wake is refused', () => {
  for (const bad of ['', 'not json', '[]', '{}', undefined]) assert.deepEqual(bindingRefusal(bad, subject), MISSING, String(bad));
});

test('an entry with no generation id never matches', () => {
  assert.deepEqual(bindingRefusal(wake({ ...subject, generation: {} }), { ...subject, generation: {} }), STALE);
});
