// SC-01a: the pure sections of the v2 status. The sections are frozen, closed and free of free text, and a refusal
// remedy comes from the catalogue, so the lines a user reads are the ones the reviewed text fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REMEDIES } from '../../cimmeria/remedies.mjs';
import { NEXT_TEXT } from '../../cimmeria/status-render.mjs';
import {
  EVENT_KINDS,
  REFUSAL_NOTICE_CODES,
  STAGE_STATES,
  STATE_HEAD,
  STATE_NEXT,
  STATUS_FOOTER,
  STEERING,
  lastEventLine,
  remedyLines,
  steeringLine,
} from '../../cimmeria/status-steering.mjs';

const SOURCE = readFileSync(new URL('../../cimmeria/status-steering.mjs', import.meta.url), 'utf8');
const POLICY = JSON.parse(readFileSync(new URL('../../cimmeria/policy.json', import.meta.url), 'utf8'));

/** assertClosed: the call throws the shared closed-set TypeError that names the field. */
function assertClosed(fn, field) {
  assert.throws(fn, (error) => error instanceof TypeError
    && error.message === `status: ${field} is outside its closed set`);
}

test('SC-01a the module reads no file, clock, environment or network', () => {
  for (const token of ['node:fs', 'node:child_process', 'node:http', 'fetch(', 'FACTORY_NOW', 'Date.now', 'process.env']) {
    assert.equal(SOURCE.includes(token), false, `status-steering.mjs must not use ${token}`);
  }
});

test('SC-01a remedyLines renders the catalogue Why and To clear for a refusal', () => {
  assert.deepEqual(remedyLines({ what: 'rejected', where: 'admission', code: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove' }), [
    '- **What:** rejected',
    '- **Where:** admission',
    '- **Why:** The approver does not hold an approver role.',
    '- **To clear it:** A person with an approver role re-applies the opt-in label.',
    '- *Last resort:* Ask a maintainer on the thread.',
  ]);
});

test('SC-01a remedyLines takes Why and To clear from the resume action when there is no code', () => {
  assert.deepEqual(remedyLines({ what: 'blocked', where: 'pre-model', code: null, resume: 'human' }), [
    '- **What:** blocked',
    '- **Where:** pre-model',
    '- **Why:** See the run log.',
    `- **To clear it:** ${NEXT_TEXT.human}`,
    '- *Last resort:* Ask a maintainer on the thread.',
  ]);
});

test('SC-01a remedyLines never takes a Why from its input', () => {
  const lines = remedyLines({ what: 'rejected', where: 'admission', code: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove', why: 'Free text' });
  assert.equal(lines[2], '- **Why:** The approver does not hold an approver role.');
});

test('SC-01a remedyLines throws on a value outside its closed set and names the field', () => {
  assertClosed(() => remedyLines({ what: 'Free text', where: 'admission', code: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove' }), 'what');
  assertClosed(() => remedyLines({ what: 'rejected', where: 'moon', code: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove' }), 'where');
  assertClosed(() => remedyLines({ what: 'rejected', where: 'admission', code: 'NOPE', resume: 'reapprove' }), 'code');
  assertClosed(() => remedyLines({ what: 'blocked', where: 'pre-model', code: null, resume: 'later' }), 'resume');
});

test('SC-01a steeringLine prefixes the state steering and throws on an unknown state', () => {
  assert.equal(steeringLine('paused'), `**Steering:** ${STEERING.paused}`);
  assertClosed(() => steeringLine('halted'), 'state');
});

test('SC-01a lastEventLine renders an accepted and a refused event exactly', () => {
  assert.equal(
    lastEventLine({ kind: 'labeled', actor: 'fixture-maintainer', verdict: 'accepted', code: null }),
    'Last event: `labeled` by `fixture-maintainer`: \u2705 accepted',
  );
  assert.equal(
    lastEventLine({ kind: 'labeled', actor: 'fixture-outsider', verdict: 'refused', code: 'UNAUTHORIZED_APPROVAL' }),
    'Last event: `labeled` by `fixture-outsider`: \u274C refused (`UNAUTHORIZED_APPROVAL`)',
  );
  assert.equal(lastEventLine(null), null);
});

test('SC-01a lastEventLine throws on an unsafe actor, a bad kind and an accepted event with a code', () => {
  const base = { kind: 'labeled', actor: 'fixture-maintainer', verdict: 'accepted', code: null };
  assertClosed(() => lastEventLine({ ...base, actor: 'two words' }), 'lastEvent.actor');
  assertClosed(() => lastEventLine({ ...base, actor: 'a`b' }), 'lastEvent.actor');
  assertClosed(() => lastEventLine({ ...base, kind: 'closed' }), 'lastEvent.kind');
  assertClosed(() => lastEventLine({ ...base, code: 'UNAUTHORIZED_APPROVAL' }), 'lastEvent.verdict');
});

test('SC-01a the state tables have the frozen keys in order', () => {
  const states = ['not_started', 'queued', 'running', 'finished', 'stopped', 'paused', 'refused'];
  assert.deepEqual(Object.keys(STATE_HEAD), states);
  assert.deepEqual(Object.keys(STEERING), states);
  assert.deepEqual(Object.keys(STATE_NEXT), ['not_started', 'queued', 'running']);
  assert.equal(Object.keys(STAGE_STATES).length, 11);
  assert.equal(STATE_HEAD.finished, '\u2705 Finished');
  assert.equal(STAGE_STATES.waiting, '\u23F8\uFE0F Waiting for an operator');
});

test('SC-01a the refusal notice codes are catalogue codes and exclude the silent ones', () => {
  assert.deepEqual(REFUSAL_NOTICE_CODES, ['UNAUTHORIZED_APPROVAL', 'STALE_APPROVAL', 'INCOMPLETE_PACKET', 'UNSUPPORTED_KIND',
    'PACKET_FORM_INCOMPLETE', 'RESEARCH_FORM_INCOMPLETE', 'DOCS_FORM_INCOMPLETE', 'CHORE_FORM_INCOMPLETE']);
  for (const code of REFUSAL_NOTICE_CODES) assert.ok(Object.hasOwn(REMEDIES, code), code);
  for (const code of ['BOT_LOOP', 'UNTRUSTED_ACTOR', 'UNSUPPORTED_ROUTE']) assert.equal(REFUSAL_NOTICE_CODES.includes(code), false);
  assert.deepEqual(EVENT_KINDS, ['opened', 'labeled', 'reopened', 'edited']);
});

test('SC-01a the steering label is the opt-in label of policy.json and no steering line is a command', () => {
  assert.ok(STEERING.not_started.includes(`\`${POLICY.optInLabel}\``));
  for (const line of Object.values(STEERING)) assert.equal(line.includes('/factory'), false, line);
  assert.equal(STATUS_FOOTER, '_The factory updates this comment at every stage; edits to it are overwritten._');
});
