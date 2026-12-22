// Offline tests for the code lane switch: refusal order, stop codes and silent codes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANE, STOPS, laneRefusal, stopText } from '../../cimmeria/code/lane.mjs';

// Every stop code named in the factory contract, grouped as the contract groups them.
const CONTRACT_CODES = [
  'LANE_DISABLED', 'LANE_OFF', 'PAUSED', 'RERUN', 'NOT_APPROVED',
  'NOT_OPTED_IN', 'ISSUE_CLOSED', 'FORM_INCOMPLETE', 'EDITED_AFTER_LABEL', 'ALREADY_RUNNING', 'RUN_UNREADABLE', 'BUSY',
  'MODEL_FAILED', 'MODEL_BLOCKED', 'BAD_RESULT', 'BAD_HANDOFF',
  'PROTECTED_PATH', 'BAD_PATH', 'FILE_MODE', 'BINARY_FILE', 'TOO_LARGE', 'EMPTY_CHANGE', 'PATCH_FAILED',
  'TREE_MISMATCH', 'BRANCH_MOVED', 'ISSUE_CHANGED', 'ISSUE_NOT_READY', 'DEPENDENCY_OPEN',
  'CI_TIMEOUT', 'CI_NOT_FULL', 'ROUNDS_EXHAUSTED', 'RUN_DIED',
  'PLAN_MISSING', 'PLAN_CHANGED', 'PLAN_OLD', 'PLAN_TOO_BIG',
];
const SILENT_CODES = ['LANE_DISABLED', 'LANE_OFF', 'PAUSED', 'RERUN', 'NOT_APPROVED'];

const OPEN_LANE = { ...LANE, enabled: true };
const PASSING_ENV = {
  FACTORY_CODE: 'on',
  FACTORY_MODE: 'triage',
  FACTORY_PAUSED_SNAPSHOT: '0',
  GITHUB_RUN_ATTEMPT: '1',
};

test('laneRefusal passes when the lane is enabled and every environment check passes', () => {
  assert.equal(laneRefusal(PASSING_ENV, OPEN_LANE), null);
});

test('laneRefusal: the committed lane.json passes with a good environment and refuses with FACTORY_CODE unset', () => {
  assert.equal(LANE.enabled, true);
  assert.equal(laneRefusal(PASSING_ENV), null);
  assert.equal(laneRefusal({ ...PASSING_ENV, FACTORY_CODE: undefined }).code, 'LANE_OFF');
});

test('laneRefusal: a lane with the switch off refuses with LANE_DISABLED', () => {
  assert.equal(laneRefusal(PASSING_ENV, { ...LANE, enabled: false }).code, 'LANE_DISABLED');
});

test('laneRefusal: each refusal in turn, from a passing environment and lane', () => {
  const rows = [
    ['switch off in the lane', { ...LANE, enabled: false }, PASSING_ENV, 'LANE_DISABLED'],
    ['FACTORY_CODE is not on', OPEN_LANE, { ...PASSING_ENV, FACTORY_CODE: 'off' }, 'LANE_OFF'],
    ['FACTORY_CODE is missing', OPEN_LANE, { ...PASSING_ENV, FACTORY_CODE: undefined }, 'LANE_OFF'],
    ['FACTORY_MODE is not triage', OPEN_LANE, { ...PASSING_ENV, FACTORY_MODE: 'build' }, 'LANE_OFF'],
    ['pause snapshot is 1', OPEN_LANE, { ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: '1' }, 'PAUSED'],
    ['pause snapshot is missing', OPEN_LANE, { ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: undefined }, 'PAUSED'],
    ['run attempt is 2', OPEN_LANE, { ...PASSING_ENV, GITHUB_RUN_ATTEMPT: '2' }, 'RERUN'],
    ['run attempt is missing', OPEN_LANE, { ...PASSING_ENV, GITHUB_RUN_ATTEMPT: undefined }, 'RERUN'],
  ];
  for (const [name, lane, env, code] of rows) {
    const refusal = laneRefusal(env, lane);
    assert.ok(refusal, name);
    assert.equal(refusal.code, code, name);
    assert.equal(typeof refusal.reason, 'string', name);
  }
});

test('laneRefusal: the first failing check wins', () => {
  assert.equal(laneRefusal({ ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: '1' }, { ...LANE, enabled: false }).code, 'LANE_DISABLED');
  assert.equal(laneRefusal({ ...PASSING_ENV, FACTORY_CODE: 'off', GITHUB_RUN_ATTEMPT: '2' }, OPEN_LANE).code, 'LANE_OFF');
  assert.equal(laneRefusal({ ...PASSING_ENV, FACTORY_CODE: 'off', FACTORY_PAUSED_SNAPSHOT: '1' }, OPEN_LANE).code, 'LANE_OFF');
  assert.equal(laneRefusal({ ...PASSING_ENV, FACTORY_PAUSED_SNAPSHOT: '1', GITHUB_RUN_ATTEMPT: '2' }, OPEN_LANE).code, 'PAUSED');
});

test('STOPS holds exactly the contract codes, and stopText rejects others', () => {
  assert.deepEqual(Object.keys(STOPS).sort(), [...CONTRACT_CODES].sort());
  for (const code of CONTRACT_CODES) {
    assert.equal(typeof stopText(code), 'string', code);
    assert.ok(stopText(code).length > 0, code);
  }
  assert.throws(() => stopText('NOPE'), /unknown stop code/);
  assert.throws(() => stopText('constructor'), /unknown stop code/);
});

test('stopText returns the plain sentence for ALREADY_RUNNING', () => {
  assert.equal(
    stopText('ALREADY_RUNNING'),
    'A build for this issue is already running. Wait for it to finish, then add the label again.',
  );
});

test('the code lane page has a table row, with the STOPS text, for every code that is not silent', () => {
  const page = readFileSync(new URL('../../../docs/architecture/factory-code-lane.md', import.meta.url), 'utf8');
  const rows = new Set(page.split(/\r?\n/));
  for (const [code, stop] of Object.entries(STOPS)) {
    if (stop.silent) continue;
    assert.ok(rows.has(`| \`${code}\` | ${stop.text} |`), `no row for ${code} in factory-code-lane.md`);
  }
});

test('the silent codes are exactly the five silent codes of the contract', () => {
  const silent = Object.keys(STOPS).filter((code) => STOPS[code].silent).sort();
  assert.deepEqual(silent, [...SILENT_CODES].sort());
});
