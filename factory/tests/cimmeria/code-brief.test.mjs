// The code lane brief, version 2: the criteria and comments keys, their defaults, and the refusals of checkBrief.
// Every test is offline and uses invented logins and numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkBrief, makeBrief } from '../../cimmeria/code/brief.mjs';

const TITLE = 'Add a status line';
const BODY = '### Acceptance criteria\n\n- Keep the old path.\n- Add the new check.\n';
const SHA = '0123456789abcdef0123456789abcdef01234567';
const INPUT = {
  issue: 7, generation: 2, title: TITLE, body: BODY, form: 'packet', kind: 'packet',
  base_sha: SHA, run_id: 11, status_id: 12,
};

test('a brief from a body with two criteria holds AC1 and AC2', () => {
  const brief = makeBrief(INPUT);
  assert.equal(brief.version, 2);
  assert.deepEqual(brief.criteria, [
    { id: 'AC1', text: 'Keep the old path.', origin: 'author' },
    { id: 'AC2', text: 'Add the new check.', origin: 'author' },
  ]);
  assert.deepEqual(brief.comments, []);
  assert.deepEqual(brief.systems, []);
  assert.deepEqual(brief.advisors, []);
  assert.equal(brief.research, null);
  assert.equal(brief.plan, null);
});

test('version 1 is refused', () => {
  assert.throws(() => checkBrief({ ...makeBrief(INPUT), version: 1 }), /version must be 2/);
});

test('a criterion out of order, with an empty text or a third origin, is refused', () => {
  const brief = makeBrief(INPUT);
  const [first, second] = brief.criteria;
  assert.throws(() => checkBrief({ ...brief, criteria: [second, first] }), /criteria/);
  assert.throws(() => checkBrief({ ...brief, criteria: [{ ...first, text: '' }, second] }), /AC1 text/);
  assert.throws(() => checkBrief({ ...brief, criteria: [{ ...first, origin: 'other' }, second] }), /AC1 origin/);
});

test('prior.comments is refused as an unknown field', () => {
  const brief = makeBrief(INPUT);
  assert.throws(
    () => checkBrief({ ...brief, prior: { pr: null, head_sha: SHA, comments: [] } }),
    /prior\.comments is not a prior field/,
  );
});
