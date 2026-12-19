// AR5.6 (C34, E-R3-9, Borrow): holds. Only a `hold` decision makes a hold. A Claude hold is released only by a newer
// command from a person once the upstream is clear; a rate-limit hold is released when the limit clears. The module is pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { holdFor, holdMarker, parseHold, releaseHold } from '../../cimmeria/hold.mjs';
import { transientDecision } from '../../cimmeria/transient.mjs';

const SITE = Object.freeze({ since: '2026-01-01T00:00:00.000Z', issue: 12, generation: '7', agent: 'triage' });
const COMMAND = Object.freeze({ human: true, issue: 12, generation: '7', createdAt: '2026-01-01T00:05:00.000Z' });
const CLAUDE_CLASSES = ['subscription_exhausted', 'claude_auth_expired'];
const holdOf = (cls, site = SITE) => holdFor(transientDecision({ cls }), site);

test('AR5.6 only a hold decision makes a hold', () => {
  assert.equal(holdFor(transientDecision({ cls: 'github_unavailable', written: false }), SITE), null);
  assert.equal(holdFor(transientDecision({ cls: 'unknown' }), SITE), null);
  const hold = holdOf('subscription_exhausted');
  assert.deepEqual(hold, { cls: 'subscription_exhausted', release: 'human', since: SITE.since, issue: 12, generation: '7', agent: 'triage' });
  assert.ok(Object.isFrozen(hold));
});

test('AR5.6 a Claude hold is released by a newer person\'s command with the upstream clear', () => {
  for (const cls of CLAUDE_CLASSES) {
    assert.deepEqual(releaseHold(holdOf(cls), { command: COMMAND, clear: true }), { released: true, why: 'released by a person' }, cls);
  }
});

test('AR5.6 time alone never releases a Claude hold', () => {
  for (const cls of CLAUDE_CLASSES) {
    assert.deepEqual(releaseHold(holdOf(cls), { clear: true }), { released: false, why: 'held until a person acts' }, cls);
  }
});

test('AR5.6 a command older than the hold does not release it', () => {
  const hold = holdOf('claude_auth_expired');
  const equal = { ...COMMAND, createdAt: SITE.since };
  const before = { ...COMMAND, createdAt: '2025-12-31T23:59:00.000Z' };
  assert.deepEqual(releaseHold(hold, { command: equal, clear: true }), { released: false, why: 'command older than the hold' });
  assert.deepEqual(releaseHold(hold, { command: before, clear: true }), { released: false, why: 'command older than the hold' });
});

test('AR5.6 a bot command or one for another generation does not release it', () => {
  const hold = holdOf('subscription_exhausted');
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, human: false }, clear: true }),
    { released: false, why: 'command not from a person' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, generation: '8' }, clear: true }),
    { released: false, why: 'command for another issue or generation' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, issue: 13 }, clear: true }),
    { released: false, why: 'command for another issue or generation' });
});

test('AR5.6 a command does not release a hold while the upstream is not clear', () => {
  const hold = holdOf('claude_auth_expired');
  assert.deepEqual(releaseHold(hold, { command: COMMAND, clear: false }), { released: false, why: 'upstream not clear' });
  assert.deepEqual(releaseHold(hold, { command: COMMAND }), { released: false, why: 'upstream not clear' });
});

test('AR5.6 a rate-limit hold releases when the limit clears, with no command', () => {
  const hold = holdOf('github_rate_limited');
  assert.equal(hold.release, 'time');
  assert.deepEqual(releaseHold(hold, { clear: true }), { released: true, why: 'limit cleared' });
  assert.deepEqual(releaseHold(hold, { clear: false }), { released: false, why: 'upstream not clear' });
});

test('AR5.6 edge inputs keep a human hold closed', () => {
  const hold = holdOf('claude_auth_expired');
  assert.deepEqual(releaseHold(null, { clear: false }), { released: true, why: 'no hold' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, human: undefined }, clear: true }), { released: false, why: 'command not from a person' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, human: 'yes' }, clear: true }), { released: false, why: 'command not from a person' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, createdAt: 'garbage' }, clear: true }), { released: false, why: 'command older than the hold' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, createdAt: undefined }, clear: true }), { released: false, why: 'command older than the hold' });
  assert.equal(holdFor(transientDecision({ cls: 'claude_auth_expired' }), { ...SITE, generation: 7 }).generation, '7');
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), { ...SITE, generation: '' }), TypeError);
  assert.throws(() => holdFor({ action: 'hold', cls: 'claude_auth_expired', release: null }, SITE), TypeError);
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), { ...SITE, since: '2026-01-01 00:00:00' }), TypeError);
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), { ...SITE, since: 123 }), TypeError);
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), { ...SITE, generation: 'a b' }), TypeError);
});

test('AR5.6 malformed inputs fail closed', () => {
  const hold = holdOf('claude_auth_expired');
  const claude = transientDecision({ cls: 'claude_auth_expired' });
  assert.throws(() => holdFor(claude, { ...SITE, since: 'garbage' }), TypeError);
  assert.throws(() => holdFor(claude, { ...SITE, issue: '12' }), TypeError);
  assert.throws(() => holdFor(claude, { ...SITE, issue: 1.5 }), TypeError);
  assert.throws(() => holdFor(claude, { ...SITE, agent: undefined }), TypeError);
  for (const clear of ['yes', 1, null]) {
    assert.deepEqual(releaseHold(hold, { command: COMMAND, clear }), { released: false, why: 'upstream not clear' }, String(clear));
  }
});

test('AR5.6 absent input is tolerated', () => {
  const hold = holdOf('claude_auth_expired');
  assert.equal(parseHold('an ordinary comment'), null);
  assert.equal(parseHold(''), null);
  assert.equal(parseHold(undefined), null);
  assert.equal(holdFor(undefined, SITE), null);
  assert.deepEqual(releaseHold(hold), { released: false, why: 'upstream not clear' });
  assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, generation: 7 }, clear: true }),
    { released: true, why: 'released by a person' });
});
test('AR5.6 the hold marker round-trips and the module is pure', () => {
  assert.deepEqual(parseHold(holdMarker(holdOf('subscription_exhausted'))), holdOf('subscription_exhausted'));
  assert.deepEqual(parseHold(holdMarker(holdOf('github_rate_limited'))), holdOf('github_rate_limited'));
  const hold = holdOf('claude_auth_expired');
  assert.deepEqual(parseHold('x ' + holdMarker(hold) + ' y'), hold);
  assert.equal(parseHold(holdMarker(hold).replace('cls=claude_auth_expired', 'cls=nope')), null);
  const site = (patch) => ({ ...SITE, ...patch });
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), site({ since: 'not a date' })), TypeError);
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), site({ issue: 0 })), TypeError);
  assert.throws(() => holdFor(transientDecision({ cls: 'claude_auth_expired' }), site({ agent: 'Bad' })), TypeError);
  const source = readFileSync(new URL('../../cimmeria/hold.mjs', import.meta.url), 'utf8');
  for (const token of ['node:fs', 'node:child_process', 'fetch(', 'FACTORY_NOW', 'Date.now', 'FACTORY_PAUSED']) {
    assert.ok(!source.includes(token), `hold.mjs must not contain ${token}`);
  }
});
