// Factory numbered acceptance criteria (R4-24): unit tests for authorCriteria and gradeContract (offline).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authorCriteria, gradeContract } from '../../cimmeria/code/criteria.mjs';

/** An issue body whose only section is the acceptance criteria. */
const withCriteria = (lines) => `### Acceptance criteria\n${lines}\n`;

test('criteria: dashed, numbered and checkbox lists give the same texts and AC1 to AC3', () => {
  const texts = ['Login works', 'Saves survive a restart', 'Logs stay quiet'];
  const dashed = withCriteria('- Login works\n- Saves survive a restart\n- Logs stay quiet');
  const numbered = withCriteria('1. Login works\n2) Saves survive a restart\n3. Logs stay quiet');
  const checkbox = withCriteria('- [ ] Login works\n- [x] Saves survive a restart\n* [X] Logs stay quiet');
  for (const body of [dashed, numbered, checkbox]) {
    const criteria = authorCriteria(body);
    assert.deepEqual(criteria.map((c) => c.text), texts);
    assert.deepEqual(criteria.map((c) => c.id), ['AC1', 'AC2', 'AC3']);
    assert.ok(criteria.every((c) => c.origin === 'author'));
  }
});

test('criteria: a nested item and a wrapped line stay in their parent; a dash in a fence starts nothing', () => {
  const body = withCriteria(
    '- First rule\n  wrapped line\n  - nested detail\n- Second rule\n```\n- not an item\n```',
  );
  const criteria = authorCriteria(body);
  assert.equal(criteria.length, 2);
  assert.equal(criteria[0].text, 'First rule\n  wrapped line\n  - nested detail');
  assert.equal(criteria[1].text, 'Second rule\n```\n- not an item\n```');

  const fenced = withCriteria('Run this:\n```\n- inside the fence\n```');
  assert.deepEqual(authorCriteria(fenced).map((c) => c.text), ['Run this:\n```\n- inside the fence\n```']);

  assert.deepEqual(authorCriteria(withCriteria('- a\n* * *\n- b')).map((c) => c.text), ['a\n* * *', 'b']);
});

test('criteria: an intro ending with a colon is dropped; other paragraphs are criteria', () => {
  const intro = withCriteria('The review must check these:\n- Login works');
  assert.deepEqual(authorCriteria(intro).map((c) => c.text), ['Login works']);

  const paragraph = withCriteria('The build is green.\n\n- Login works');
  assert.deepEqual(authorCriteria(paragraph).map((c) => c.text), ['The build is green.', 'Login works']);

  const noList = withCriteria('First paragraph.\n\nSecond paragraph.\nstill second.');
  assert.deepEqual(authorCriteria(noList).map((c) => c.text), [
    'First paragraph.',
    'Second paragraph.\nstill second.',
  ]);
});

test('criteria: no section, None and an empty section give []; 30 pass and 31 throw; 1,001 characters throw', () => {
  assert.deepEqual(authorCriteria(''), []);
  assert.deepEqual(authorCriteria('### Steps\nDo it.\n'), []);
  assert.deepEqual(authorCriteria(withCriteria('None')), []);
  assert.deepEqual(authorCriteria('### Acceptance criteria\n\n<!-- nothing yet -->\n'), []);

  const items = (count) => Array.from({ length: count }, (_, index) => `- item ${index + 1}`).join('\n');
  assert.equal(authorCriteria(withCriteria(items(30))).length, 30);
  assert.throws(() => authorCriteria(withCriteria(items(31))), RangeError);

  assert.throws(() => authorCriteria(withCriteria(`- ${'x'.repeat(1001)}`)), RangeError);
  assert.equal(authorCriteria(withCriteria(`- ${'x'.repeat(1000)}`))[0].text.length, 1000);
});

test('criteria: CRLF and LF bodies give the same result', () => {
  const lf = '### Steps\nDo it.\n\n### Acceptance criteria\nThe review checks:\n- Login works\n- Logs stay quiet\n';
  const crlf = lf.replace(/\n/g, '\r\n');
  assert.deepEqual(authorCriteria(crlf), authorCriteria(lf));
  assert.equal(authorCriteria(lf).length, 2);
});

test('grade: all met is ok; each defect is not ok; cannot_check alone is ok and listed in toCheck', () => {
  const criteria = authorCriteria(withCriteria('- One\n- Two\n- Three'));
  const met = (id) => ({ id, status: 'met', evidence: 'seen in the diff' });

  const allMet = gradeContract(criteria, [met('AC1'), met('AC2'), met('AC3')]);
  assert.equal(allMet.ok, true);
  assert.deepEqual(allMet.unmet, []);

  const notMet = gradeContract(criteria, [met('AC1'), met('AC2'), { id: 'AC3', status: 'not_met', evidence: 'x' }]);
  assert.equal(notMet.ok, false);
  assert.equal(notMet.unmet.length, 1);

  const missing = gradeContract(criteria, [met('AC1'), met('AC2')]);
  assert.equal(missing.ok, false);
  assert.equal(missing.rows[2].status, 'missing');

  const twice = gradeContract(criteria, [met('AC1'), met('AC2'), met('AC3'), met('AC3')]);
  assert.equal(twice.ok, false);
  assert.equal(twice.rows[2].status, 'not_met');
  assert.equal(twice.rows[2].evidence, 'answered twice');

  const badStatus = gradeContract(criteria, [met('AC1'), met('AC2'), { id: 'AC3', status: 'maybe', evidence: 'x' }]);
  assert.equal(badStatus.ok, false);
  assert.equal(badStatus.rows[2].status, 'not_met');

  const noEvidence = gradeContract(criteria, [met('AC1'), met('AC2'), { id: 'AC3', status: 'met', evidence: '  ' }]);
  assert.equal(noEvidence.ok, false);
  assert.equal(noEvidence.rows[2].evidence, 'no evidence given');

  const check = gradeContract(criteria, [met('AC1'), met('AC2'), { id: 'AC3', status: 'cannot_check', evidence: 'no rig' }]);
  assert.equal(check.ok, true);
  assert.deepEqual(check.toCheck.map((row) => row.id), ['AC3']);

  const unknown = gradeContract(criteria, [met('AC1'), met('AC2'), met('AC3'), met('AC9')]);
  assert.equal(unknown.ok, true);
  assert.equal(unknown.rows.length, 3);

  assert.equal(gradeContract([], [met('AC1')]).ok, false);
});
