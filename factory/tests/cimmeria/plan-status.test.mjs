// Offline tests for the planning status comment: marker round trip, bot filter and rendering.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatStatus, parseStatus } from '../../cimmeria/code/status.mjs';
import {
  formatPlanStatus,
  latestPlanStatus,
  parsePlanStatus,
  renderPlanStatus,
} from '../../cimmeria/plan/status.mjs';

const BOT = 'factory-bot';
const FIELDS = { issue: 12, gen: 345, run: 678, state: 'running', stage: 'research' };

test('formatPlanStatus and parsePlanStatus round trip every state and stage', () => {
  for (const state of ['running', 'done', 'stopped']) {
    for (const stage of ['research', 'refine', 'plan']) {
      const fields = { ...FIELDS, state, stage };
      const marker = formatPlanStatus(fields);
      assert.equal(marker, `<!-- cimmeria-factory:plan v1 issue=12 gen=345 run=678 state=${state} stage=${stage} -->`);
      assert.deepEqual(parsePlanStatus(`${marker}\n\nbody`), fields);
    }
  }
});

test('formatPlanStatus refuses a bad count, state or stage', () => {
  assert.throws(() => formatPlanStatus({ ...FIELDS, issue: -1 }), TypeError);
  assert.throws(() => formatPlanStatus({ ...FIELDS, gen: 1.5 }), TypeError);
  assert.throws(() => formatPlanStatus({ ...FIELDS, state: 'ready' }), TypeError);
  assert.throws(() => formatPlanStatus({ ...FIELDS, stage: 'intake' }), TypeError);
});

test('a code-lane marker is not read as a planning one, and the other way round', () => {
  const codeMarker = formatStatus({ issue: 12, gen: 345, run: 678, state: 'running', round: 0, pr: 0 });
  assert.equal(parsePlanStatus(`${codeMarker}\n\nbody`), null);
  const planMarker = formatPlanStatus(FIELDS);
  assert.equal(parseStatus(`${planMarker}\n\nbody`), null);
});

test('a marker on the second line is ignored', () => {
  const marker = formatPlanStatus(FIELDS);
  assert.equal(parsePlanStatus(`Some text\n${marker}`), null);
  assert.equal(parsePlanStatus(`${marker} extra`), null);
  assert.equal(parsePlanStatus(null), null);
});

test('latestPlanStatus takes the highest id from the bot only', () => {
  const comments = [
    { id: 7, user: { login: BOT }, body: `${formatPlanStatus({ ...FIELDS, state: 'done', stage: 'plan' })}\n\nnew` },
    { id: 5, user: { login: BOT }, body: `${formatPlanStatus({ ...FIELDS, state: 'running', stage: 'refine' })}\n\nold` },
    { id: 9, user: { login: 'someone-else' }, body: `${formatPlanStatus({ ...FIELDS, state: 'stopped' })}\n\nfake` },
    { id: 11, user: { login: BOT }, body: 'no marker here' },
  ];
  const latest = latestPlanStatus(comments, BOT);
  assert.deepEqual(latest, { id: 7, ...FIELDS, state: 'done', stage: 'plan' });
  assert.equal(latestPlanStatus([], BOT), null);
  assert.equal(latestPlanStatus(comments, ''), null);
});

test('renderPlanStatus writes the marker, the heading for the stage, the text and the links', () => {
  const research = renderPlanStatus({ ...FIELDS, stage: 'research' }, { runUrl: 'https://example.invalid/run/1' });
  assert.equal(
    research,
    [
      formatPlanStatus(FIELDS),
      '',
      'Factory planning: working on the research (step 1 of 3).',
      '',
      'Run log: https://example.invalid/run/1',
    ].join('\n'),
  );
  const refine = renderPlanStatus({ ...FIELDS, stage: 'refine' });
  assert.ok(refine.includes('Factory planning: working on the acceptance criteria (step 2 of 3).'));
  const plan = renderPlanStatus({ ...FIELDS, stage: 'plan' });
  assert.ok(plan.includes('Factory planning: working on the plan (step 3 of 3).'));
  const done = renderPlanStatus({ ...FIELDS, state: 'done', stage: 'plan' }, { planUrl: 'https://example.invalid/plan' });
  assert.ok(done.includes('Factory planning: done. Read the plan, then add factory:build to approve it.'));
  assert.ok(done.endsWith('Plan: https://example.invalid/plan'));
  const stopped = renderPlanStatus({ ...FIELDS, state: 'stopped' }, { text: 'Ask @someone about it.' });
  assert.ok(stopped.includes('Factory planning: stopped.'));
  assert.ok(stopped.includes('Ask @\u200Bsomeone about it.'));
  assert.equal(stopped.includes('@someone'), false);
  const loose = renderPlanStatus({ ...FIELDS, state: 'stopped' }, { text: 'Closes **#12** &#64;someone' });
  assert.equal(loose.includes('**#12'), false);
  assert.equal(loose.includes('&#64;'), false);
});
