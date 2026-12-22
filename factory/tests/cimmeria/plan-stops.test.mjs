// Offline tests for the planning switch: refusal order, stop codes and silent codes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { PLAN_STOPS, planRefusal, planStopText } from '../../cimmeria/plan/stops.mjs';

const SILENT_CODES = ['LANE_DISABLED', 'LANE_OFF', 'PAUSED', 'RERUN', 'NOT_APPROVED'];
const LOUD_CODES = [
  'NOT_OPTED_IN', 'ISSUE_CLOSED', 'ISSUE_NOT_READY', 'FORM_INCOMPLETE', 'DEPENDENCY_OPEN',
  'EDITED_AFTER_LABEL', 'ALREADY_RUNNING', 'RUN_UNREADABLE', 'MODEL_FAILED', 'BAD_RESULT',
  'BAD_HANDOFF', 'ISSUE_CHANGED', 'PLAN_INVALID', 'PLAN_QUESTIONS', 'RUN_DIED',
];

const PLAN_OPEN = { ...LANE, plan: { ...LANE.plan, enabled: true } };
const PASSING_ENV = {
  FACTORY_CODE: 'on',
  FACTORY_MODE: 'triage',
  FACTORY_PAUSED_SNAPSHOT: '0',
  GITHUB_RUN_ATTEMPT: '1',
};

test('planRefusal: the committed lane.json passes with a good environment and refuses with FACTORY_CODE unset', () => {
  assert.equal(LANE.plan.enabled, true);
  assert.equal(planRefusal(PASSING_ENV), null);
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_CODE: undefined }).code, 'LANE_OFF');
});

test('planRefusal: a lane with planning switched off refuses with LANE_DISABLED', () => {
  assert.equal(planRefusal(PASSING_ENV, { ...LANE, plan: { ...LANE.plan, enabled: false } }).code, 'LANE_DISABLED');
});

test('planRefusal passes when plan.enabled is true, whatever the code lane enabled says', () => {
  assert.equal(planRefusal(PASSING_ENV, PLAN_OPEN), null);
  assert.equal(planRefusal(PASSING_ENV, { ...PLAN_OPEN, enabled: false }), null);
  assert.equal(planRefusal(PASSING_ENV, { ...LANE, enabled: true, plan: { enabled: false } }).code, 'LANE_DISABLED');
});

test('planRefusal: the environment checks refuse in order', () => {
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_CODE: undefined }, PLAN_OPEN).code, 'LANE_OFF');
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_MODE: 'build' }, PLAN_OPEN).code, 'LANE_OFF');
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: '1' }, PLAN_OPEN).code, 'PAUSED');
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: undefined }, PLAN_OPEN).code, 'PAUSED');
  assert.equal(planRefusal({ ...PASSING_ENV, GITHUB_RUN_ATTEMPT: '2' }, PLAN_OPEN).code, 'RERUN');
  assert.equal(planRefusal({ ...PASSING_ENV, FACTORY_CODE: 'off', GITHUB_RUN_ATTEMPT: '2' }, PLAN_OPEN).code, 'LANE_OFF');
});

test('PLAN_STOPS holds exactly the planning codes, and planStopText rejects others', () => {
  assert.deepEqual(Object.keys(PLAN_STOPS).sort(), [...SILENT_CODES, ...LOUD_CODES].sort());
  for (const code of [...SILENT_CODES, ...LOUD_CODES]) {
    assert.equal(typeof planStopText(code), 'string', code);
    assert.ok(planStopText(code).length > 0, code);
  }
  assert.throws(() => planStopText('NOPE'), /unknown planning stop code/);
  assert.throws(() => planStopText('constructor'), /unknown planning stop code/);
  assert.ok(Object.isFrozen(PLAN_STOPS));
});

test('the silent planning codes are exactly the five silent codes', () => {
  const silent = Object.keys(PLAN_STOPS).filter((code) => PLAN_STOPS[code].silent).sort();
  assert.deepEqual(silent, [...SILENT_CODES].sort());
});

test('every text that is shown on the issue ends with a full stop and has no code word in capitals', () => {
  for (const code of LOUD_CODES) {
    const text = planStopText(code);
    assert.ok(text.endsWith('.'), `${code} does not end with a full stop`);
    assert.equal(/\b[A-Z_]{4,}\b/.test(text), false, `${code} has a code word in capitals`);
  }
});

test('the texts name the label removal, the three forms, builds and the posted changes', () => {
  assert.match(planStopText('ISSUE_NOT_READY'), /remove the label/);
  assert.match(planStopText('FORM_INCOMPLETE'), /packet, bug or chore form/);
  assert.match(planStopText('ALREADY_RUNNING'), /or a build/);
  assert.match(planStopText('RUN_UNREADABLE'), /or build/);
  assert.match(planStopText('ISSUE_CHANGED'), /nothing more was posted/);
});

test('planRefusal says planning is switched off when only plan.enabled is false', () => {
  assert.match(planRefusal(PASSING_ENV, { ...LANE, plan: { ...LANE.plan, enabled: false } }).reason, /planning switched off/);
  assert.equal(planRefusal(PASSING_ENV, { ...LANE, enabled: true, plan: { enabled: false } }).reason, 'lane.json has planning switched off');
});

test('factory-plan-lane.md has a row for exactly the codes that are not silent, with their exact texts', () => {
  const page = readFileSync(new URL('../../../docs/architecture/factory-plan-lane.md', import.meta.url), 'utf8');
  const rows = page.split(/\r?\n/).filter((line) => /^\| `[A-Z_]+` \|/.test(line));
  const expected = Object.entries(PLAN_STOPS)
    .filter(([, stop]) => !stop.silent)
    .map(([code, stop]) => `| \`${code}\` | ${stop.text} |`);
  assert.deepEqual(rows.sort(), expected.sort());
});

test('the fixed texts for PLAN_INVALID and PLAN_QUESTIONS match the packet', () => {
  assert.equal(
    planStopText('PLAN_INVALID'),
    'The plan did not cover the issue correctly, so it was not posted. Add factory:plan again to retry.',
  );
  assert.equal(
    planStopText('PLAN_QUESTIONS'),
    'Planning stopped because a person must answer a question first. Answer in the issue text or a comment, then add factory:plan again.',
  );
});
