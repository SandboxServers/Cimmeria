// Offline tests for the code checks on the research, criteria and plan output. No model and no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { criteriaData, planData, researchData, isRepoPath } from '../../cimmeria/plan/stages.mjs';

const REAL = 'factory/cimmeria/plan/stops.mjs';
const exists = (path) => path === REAL;
const CAPS = { files: 2, lines: 100 };
// A sensitive path, so it is allowed in a plan; factory/** is owner-protected and would be refused.
const PART_FILE = 'crates/defs/src/lib.rs';

const research = (over = {}) => ({
  verdict: 'go',
  summary: 'A small change.',
  findings: [{ text: 'The stops are listed.', source: REAL }],
  files: [{ path: REAL, why: 'It holds the stops.' }],
  docs: [],
  risks: [],
  questions: [],
  ...over,
});

const AUTHOR = [
  { id: 'AC1', text: 'first', origin: 'author' },
  { id: 'AC2', text: 'second', origin: 'author' },
];
const criteria = (over = {}) => ({
  verdict: 'go',
  summary: 'Checked by tests.',
  checks: [
    { id: 'AC2', check: 'check two' },
    { id: 'AC1', check: 'check one' },
  ],
  added: [],
  out_of_scope: [],
  risk: 'low',
  questions: [],
  ...over,
});

const PART = (over = {}) => ({
  id: 'WP1',
  title: 'The part',
  depends_on: [],
  criteria: ['AC1', 'AC2'],
  files: [PART_FILE],
  steps: ['Do it.'],
  tests: ['Run it.'],
  ...over,
});
const plan = (over = {}) => ({
  verdict: 'go',
  approach: 'One part.',
  parts: [PART()],
  verify: ['Run the tests.'],
  docs: [],
  estimate: { files: 1, lines: 10 },
  questions: [],
  ...over,
});
const PLAN_CRITERIA = [{ id: 'AC1' }, { id: 'AC2' }];
const planOf = (output, caps = CAPS) => planData(output, { criteria: PLAN_CRITERIA, caps });
const reasonsOf = (output) => {
  const result = planOf(output);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PLAN_INVALID');
  return result.details;
};

test('isRepoPath accepts relative forward-slash paths only', () => {
  assert.equal(isRepoPath('factory/cimmeria/plan/stages.mjs'), true);
  for (const bad of ['', '.', '../x', 'a/./b', 'a//b', '/abs', 'C:/x', 'a\\b', 'https://x.test/a', `${'a'.repeat(301)}`]) {
    assert.equal(isRepoPath(bad), false, bad);
  }
});

test('research keeps a real path with or without a line and moves the rest to unsupported', () => {
  const result = researchData(
    research({
      findings: [
        { text: 'with a line', source: `${REAL}:12` },
        { text: 'plain', source: REAL },
        { text: 'missing', source: 'factory/cimmeria/plan/missing.mjs' },
        { text: 'parent', source: '../x' },
        { text: 'drive', source: 'C:/x' },
        { text: 'url', source: 'https://example.test/a' },
        { text: 'empty', source: '' },
      ],
    }),
    { exists: (path) => path !== 'factory/cimmeria/plan/missing.mjs' },
  );
  assert.equal(result.ok, true);
  assert.equal(result.verdict, 'go');
  assert.deepEqual(result.data.findings.map((f) => f.source), [`${REAL}:12`, REAL]);
  assert.deepEqual(result.data.unsupported.map((u) => u.source), [
    'factory/cimmeria/plan/missing.mjs',
    '../x',
    'C:/x',
    'https://example.test/a',
    '',
  ]);
});

test('research sends a file or doc that is not real to unsupported as well', () => {
  const result = researchData(research({ files: [{ path: 'nope/x.mjs', why: 'New code.' }], docs: [REAL, 'docs/none.md'] }), { exists });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data.files, []);
  assert.deepEqual(result.data.docs, [REAL]);
  assert.deepEqual(result.data.unsupported, [
    { text: 'New code.', source: 'nope/x.mjs' },
    { text: 'Named as a doc', source: 'docs/none.md' },
  ]);
});

test('research refuses when no finding is backed by a file', () => {
  const result = researchData(research({ findings: [{ text: 'gone', source: '../x' }] }), { exists });
  assert.deepEqual(result, { ok: false, code: 'BAD_RESULT', details: 'No finding is backed by a file in the repository.' });
  assert.equal(researchData(research({ verdict: 'stop', findings: [] }), { exists }).ok, true);
});

test('criteria puts the author criteria first with their text, whatever the order of checks', () => {
  const result = criteriaData(criteria(), { criteria: AUTHOR });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data.criteria, [
    { id: 'AC1', text: 'first', origin: 'author', check: 'check one' },
    { id: 'AC2', text: 'second', origin: 'author', check: 'check two' },
  ]);
});

test('criteria gives a missing check the no-check text, and an added criterion the next number', () => {
  const result = criteriaData(
    criteria({ checks: [], added: [{ text: 'extra', check: 'look', why: 'the issue needs it' }] }),
    { criteria: AUTHOR },
  );
  assert.equal(result.ok, true);
  assert.equal(result.data.criteria[0].check, 'No check was given. A person must check it.');
  assert.deepEqual(result.data.criteria[2], {
    id: 'AC3',
    text: 'extra (Added because: the issue needs it)',
    origin: 'added',
    check: 'look',
  });
});

test('criteria refuses a check for an id the author does not have, and a repeated check', () => {
  const unknown = criteriaData(criteria({ checks: [{ id: 'AC9', check: 'x' }] }), { criteria: AUTHOR });
  assert.equal(unknown.code, 'BAD_RESULT');
  const repeated = criteriaData(criteria({ checks: [{ id: 'AC1', check: 'a' }, { id: 'AC1', check: 'b' }] }), { criteria: AUTHOR });
  assert.equal(repeated.code, 'BAD_RESULT');
});

test('criteria refuses more than 30 criteria in all', () => {
  const added = Array.from({ length: 29 }, (_, i) => ({ text: `t${i}`, check: 'c', why: 'w' }));
  assert.equal(criteriaData(criteria({ added }), { criteria: AUTHOR }).ok, false);
  const fine = criteriaData(criteria({ added: added.slice(0, 28) }), { criteria: AUTHOR });
  assert.equal(fine.ok, true);
});

test('each stage refuses a list over 40 items or a text over 2,000 characters', () => {
  const long = 'x'.repeat(2001);
  const many = Array.from({ length: 41 }, () => 'q');
  for (const over of [{ summary: long }, { questions: many }]) {
    assert.equal(researchData(research(over), { exists }).code, 'BAD_RESULT');
    assert.equal(criteriaData(criteria(over), { criteria: AUTHOR }).code, 'BAD_RESULT');
  }
  for (const over of [{ approach: long }, { verify: many }]) {
    assert.equal(planOf(plan(over)).code, 'BAD_RESULT');
  }
  assert.equal(researchData(research({ summary: 'x'.repeat(2000), risks: many.slice(0, 40) }), { exists }).ok, true);
});

test('a good plan passes and each reason on its own is refused', () => {
  assert.equal(planOf(plan()).ok, true);
  assert.deepEqual(reasonsOf(plan({ parts: [] })), [
    'The plan has no part.',
    'Criterion AC1 is in no part.',
    'Criterion AC2 is in no part.',
  ]);
  assert.equal(planOf(plan({ verdict: 'stop', parts: [], questions: ['Which part?'] })).ok, true);
  assert.deepEqual(reasonsOf(plan({ parts: [PART({ id: 'WP2' })] })), ['The part ids must be WP1, WP2, ... in order.']);
  assert.deepEqual(reasonsOf(plan({ parts: [PART({ depends_on: ['WP9'] })] })), ['Part WP1 depends on WP9, which is not a part.']);
  const circle = [PART({ depends_on: ['WP2'] }), PART({ id: 'WP2', depends_on: ['WP1'] })];
  assert.deepEqual(reasonsOf(plan({ parts: circle })), ['The parts depend on each other in a circle.']);
  assert.equal(reasonsOf(plan({ parts: [PART({ depends_on: ['WP2', 'WP9'] }), PART({ id: 'WP2', depends_on: ['WP1'] })] })).length, 2);
  assert.deepEqual(reasonsOf(plan({ parts: [PART({ criteria: ['AC9'] })] })), [
    'Part WP1 names AC9, which is not a criterion.',
    'Criterion AC1 is in no part.',
    'Criterion AC2 is in no part.',
  ]);
  assert.deepEqual(reasonsOf(plan({ parts: [PART({ criteria: ['AC1'] })] })), ['Criterion AC2 is in no part.']);
  assert.deepEqual(reasonsOf(plan({ parts: [PART({ files: ['../x'] })] })), ['../x is not a repository path.']);
});

test('a plan that names a protected file is refused, and two reasons give two entries', () => {
  for (const file of ['.github/workflows/x.yml', 'Factory/x.mjs', 'CLAUDE.md', 'TESTING.md']) {
    assert.deepEqual(reasonsOf(plan({ parts: [PART({ files: [file] })] })), [`${file} is a protected file, so a plan may not change it.`]);
  }
  const both = plan({ parts: [PART({ id: 'WP2', depends_on: ['WP7'] })] });
  assert.equal(reasonsOf(both).length, 2);
});

test('too_big is true over a limit and false at the limit', () => {
  assert.equal(planOf(plan({ estimate: { files: 2, lines: 100 } })).data.too_big, false);
  assert.equal(planOf(plan({ parts: [PART({ files: [PART_FILE, 'a/b.mjs'] })] })).data.too_big, false);
  assert.equal(planOf(plan({ estimate: { files: 3, lines: 1 } })).data.too_big, true);
  assert.equal(planOf(plan({ estimate: { files: 1, lines: 101 } })).data.too_big, true);
  const threeFiles = [PART({ files: [PART_FILE] }), PART({ id: 'WP2', depends_on: ['WP1'], files: ['a/b.mjs'] }), PART({ id: 'WP3', depends_on: ['WP2'], files: ['c/d.mjs'] })];
  const result = planOf(plan({ parts: threeFiles, estimate: { files: 1, lines: 1 } }), { files: 2, lines: 100 });
  assert.equal(result.ok, true);
  assert.equal(result.data.too_big, true);
});

test('null caps are no limit: a huge plan is not too big, and a number still caps its own count', () => {
  const huge = plan({ estimate: { files: 500, lines: 90000 }, parts: [PART({ files: [PART_FILE, 'a/b.mjs', 'c/d.mjs'] })] });
  const nullResult = planOf(huge, { files: null, lines: null });
  assert.equal(nullResult.ok, true);
  assert.equal(nullResult.data.too_big, false);
  assert.equal(planOf(plan({ estimate: { files: 1, lines: 1 } }), { files: null, lines: 0 }).data.too_big, true);
  assert.equal(planOf(plan({ estimate: { files: 500, lines: 1 } }), { files: 10, lines: null }).data.too_big, true);
});

test('the lane caps let a huge plan through, so a revert to numbers fails here', () => {
  const result = planOf(plan({ estimate: { files: 500, lines: 90000 } }), LANE.caps);
  assert.equal(result.ok, true);
  assert.equal(result.data.too_big, false);
});

test('a question turns go into stop in each stage, and a stop with no question gets one', () => {
  assert.equal(researchData(research({ questions: ['Which path?'] }), { exists }).verdict, 'stop');
  assert.equal(criteriaData(criteria({ questions: ['Which way?'] }), { criteria: AUTHOR }).verdict, 'stop');
  assert.equal(planOf(plan({ questions: ['Which part?'] })).verdict, 'stop');

  const silent = criteriaData(criteria({ verdict: 'stop' }), { criteria: AUTHOR });
  assert.equal(silent.verdict, 'stop');
  assert.deepEqual(silent.data.questions, ['The model stopped without saying why.']);
});
