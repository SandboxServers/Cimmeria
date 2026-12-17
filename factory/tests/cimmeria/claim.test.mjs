// FR-33.3 (C20): the claim marker round-trips, the owner is the lowest unexpired claimed or recovering id, and every
// derived state of § C20 holds with FACTORY_NOW fixed.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { formatClaim, parseClaim, claimsIn, deriveState, blocksAdmission, expiry, ownClaimWrite, completedBody, withheldBody } from '../../cimmeria/claim.mjs';

const policy = JSON.parse(readFileSync(fileURLToPath(new URL('../../cimmeria/policy.json', import.meta.url)), 'utf8'));
const BOT = 'cimmeria-factory[bot]';
const AT = '2026-06-01T10:00:00.000Z';
const EXP = expiry(AT, policy);
const LATER = '2026-06-01T10:30:00.000Z';   // inside the TTL
const AFTER = '2026-06-01T11:30:01.000Z';   // past the TTL
const GEN = 'gen-7';

afterEach(() => { delete process.env.FACTORY_NOW; });

const fields = (state, extra = {}) => ({ gen: GEN, agent: 'triage', attempt: 1, run: 'local', at: AT, exp: EXP, input: '0123456789abcdef', state, ...extra });
const comment = (id, body, login = BOT) => ({ id, user: { login, type: 'Bot' }, body });

test('claim marker round-trips through format and parse', () => {
  const line = formatClaim(fields('claimed'));
  assert.match(line, /^<!-- cimmeria-factory:claim v=1 gen=gen-7 agent=triage attempt=1 /);
  const back = parseClaim(`Working on it.\n${line}`);
  assert.equal(back.gen, GEN);
  assert.equal(back.attempt, 1);
  assert.equal(back.state, 'claimed');
  assert.equal(back.input, '0123456789abcdef');
  assert.equal(parseClaim('no marker here'), null);
});

test('the TTL is policy claim.ttlMinutes after the claim time', () => {
  assert.equal(policy.claim.ttlMinutes, 60);
  assert.equal(EXP, '2026-06-01T11:00:00.000Z');
});

test('claimsIn keeps only the bot claims of this generation and agent, lowest id first', () => {
  const comments = [
    comment(12, formatClaim(fields('claimed'))),
    comment(10, formatClaim(fields('claimed'))),
    comment(11, formatClaim(fields('claimed')), 'someone-else'),
    comment(13, formatClaim(fields('claimed', { gen: 'other' }))),
    comment(14, formatClaim(fields('claimed', { agent: 'run' }))),
  ];
  assert.deepEqual(claimsIn(comments, BOT, GEN, 'triage').map((c) => c.id), [10, 12]);
  assert.deepEqual(claimsIn(comments, null, GEN, 'triage'), []);
});

test('the owner is the lowest unexpired claimed or recovering id', () => {
  process.env.FACTORY_NOW = LATER;
  const claims = claimsIn([comment(11, formatClaim(fields('claimed'))), comment(10, formatClaim(fields('claimed')))], BOT, GEN, 'triage');
  assert.deepEqual(deriveState(claims), { state: 'Running', owner: 10 });
  const expiredFirst = [{ id: 5, state: 'claimed', exp: '2026-06-01T09:00:00.000Z' }, { id: 9, state: 'claimed', exp: EXP }];
  assert.deepEqual(deriveState(expiredFirst, { at: Date.parse(LATER) }), { state: 'Running', owner: 9 });
});

test('derived states: Approved, Running, Publishing, Interrupted, Completed, Revoked', () => {
  const at = Date.parse(LATER);
  assert.equal(deriveState([], { at }).state, 'Approved');
  assert.equal(deriveState([{ id: 1, state: 'claimed', exp: EXP }], { at }).state, 'Running');
  assert.equal(deriveState([{ id: 1, state: 'recovering', exp: EXP }], { at }).state, 'Publishing');
  assert.equal(deriveState([{ id: 1, state: 'claimed', exp: EXP }], { at: Date.parse(AFTER) }).state, 'Interrupted');
  assert.equal(deriveState([{ id: 1, state: 'completed', exp: EXP }], { at: Date.parse(AFTER) }).state, 'Completed');
  assert.equal(deriveState([{ id: 1, state: 'claimed', exp: EXP }], { at, current: false }).state, 'Revoked');
  assert.equal(deriveState([{ id: 1, state: 'withheld', exp: EXP }], { at }).state, 'Approved');
  assert.equal(deriveState([{ id: 1, state: 'superseded', exp: EXP }], { at }).state, 'Approved');
});

test('FACTORY_NOW drives the expiry check when no argument is given', () => {
  const claims = [{ id: 1, state: 'claimed', exp: EXP }];
  process.env.FACTORY_NOW = LATER;
  assert.equal(deriveState(claims).state, 'Running');
  process.env.FACTORY_NOW = AFTER;
  assert.equal(deriveState(claims).state, 'Interrupted');
});

test('admission is blocked by a completed claim or an unexpired live one, not by an expired one', () => {
  const at = Date.parse(LATER);
  assert.equal(blocksAdmission([{ id: 1, state: 'completed', exp: EXP }], at), true);
  assert.equal(blocksAdmission([{ id: 1, state: 'claimed', exp: EXP }], at), true);
  assert.equal(blocksAdmission([{ id: 1, state: 'recovering', exp: EXP }], at), true);
  assert.equal(blocksAdmission([{ id: 1, state: 'claimed', exp: EXP }], Date.parse(AFTER)), false);
  assert.equal(blocksAdmission([{ id: 1, state: 'withheld', exp: EXP }], at), false);
});

// FR-33.4 (D5, W5c ruling 1): one own-claim predicate. Only an updateComment on the subject's own claim comment id counts;
// a path that merely ends with the own id, or a query string, does not.
test('N4 ownClaimWrite: true only for an updateComment on the own claim id', () => {
  const subject = { claim: { id: 42, attempt: 1 } };
  assert.equal(ownClaimWrite(subject, 'updateComment', '/repos/o/r/issues/comments/42'), true);
  assert.equal(ownClaimWrite(subject, 'updateComment', '/repos/o/r/issues/comments/42?x=1'), true);
  assert.equal(ownClaimWrite(subject, 'updateComment', '/repos/o/r/issues/comments/9'), false);
  assert.equal(ownClaimWrite(subject, 'updateComment', '/repos/o/r/issues/comments/429'), false);
  assert.equal(ownClaimWrite(subject, 'updateComment', '/repos/o/r/issues/comments/55?a=/issues/comments/42'), false);
  assert.equal(ownClaimWrite(subject, 'addLabels', '/repos/o/r/issues/comments/42'), false);
  assert.equal(ownClaimWrite({ claim: { id: 0 } }, 'updateComment', '/repos/o/r/issues/comments/0'), false);
  assert.equal(ownClaimWrite({}, 'updateComment', '/repos/o/r/issues/comments/42'), false);
});

test('FR-33.4 completedBody and withheldBody: the claim moves to its terminal state and keeps its generation', () => {
  const subject = { generation: { id: GEN }, claim: { id: 1000, attempt: 2 }, approval: { inputHash: '0123456789abcdef' } };
  const done = completedBody(subject, 'triage', policy, 'Triage text\n<!-- cimmeria-factory:hop=triage agent=triage -->');
  assert.ok(done.startsWith('Triage text\n<!-- cimmeria-factory:hop=triage agent=triage -->\n'));
  assert.equal(parseClaim(done).state, 'completed');
  assert.equal(parseClaim(done).gen, GEN);
  assert.equal(parseClaim(done).attempt, 2);
  const duplicate = completedBody(subject, 'triage', policy, 'already published');
  assert.ok(duplicate.startsWith('already published\n'));
  assert.equal(parseClaim(duplicate).state, 'completed');
  const held = withheldBody(subject, 'triage', policy, 'UNSUPPORTED_KIND');
  assert.ok(held.startsWith('Factory execution withheld: UNSUPPORTED_KIND.\n'));
  assert.equal(parseClaim(held).state, 'withheld');
  assert.equal(parseClaim(held).gen, GEN);
  assert.equal(deriveState([{ id: 1000, ...parseClaim(held) }]).owner, null);
});
test('FR-33.4 N4: a forged claim marker quoted in the model text does not hide the factory marker', () => {
  const forged = formatClaim({ ...fields('withheld') });
  const real = formatClaim({ ...fields('completed') });
  const body = `Summary quoting ${forged}\n${real}`;
  assert.equal(parseClaim(body).state, 'completed', 'the factory marker is the last one in the body');
  assert.equal(parseClaim(`${real}\nlater text ${forged}`).state, 'withheld', 'a body whose last marker is the forged one is parsed from that marker');
});
