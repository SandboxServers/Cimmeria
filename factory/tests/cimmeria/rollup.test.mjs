// Factory parent rollup (IT-15): unit tests for the pure rollup logic (design § 4.2, § 4.3). Fixture repo and invented logins only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROLLUP_MARKER,
  assertBoxOnlyDiff,
  childState,
  parentState,
  parseRollupMarker,
  progressText,
  tickBody,
  verdictOf,
} from '../../cimmeria/rollup.mjs';

const BODY = [
  '## Summary',
  '- [ ] #11 not in a section',
  '### Waves',
  'Prose about #11 here.',
  '- [ ] #11 first packet',
  '- [x] #12 second packet',
  '- [x] check the note',
  '- [ ] #13 third packet',
  '### Notes',
  '- [x] #11 outside the section',
  '',
].join('\n');

const TICKED = [
  '## Summary',
  '- [ ] #11 not in a section',
  '### Waves',
  'Prose about #11 here.',
  '- [x] #11 first packet',
  '- [ ] #12 second packet',
  '- [x] check the note',
  '- [ ] #13 third packet',
  '### Notes',
  '- [x] #11 outside the section',
  '',
].join('\n');

const STATES = new Map([
  [11, 'done'],
  [12, 'open'],
  [13, 'blocking'],
]);

test('tickBody: ticks a done child, unticks an open one and leaves everything else alone', () => {
  assert.equal(tickBody(BODY, STATES, 'Waves'), TICKED);
});

test('tickBody: CRLF input gives CRLF output', () => {
  assert.equal(tickBody(BODY.replace(/\n/g, '\r\n'), STATES, 'Waves'), TICKED.replace(/\n/g, '\r\n'));
});

test('tickBody: a second run on its own output changes nothing', () => {
  const once = tickBody(BODY, STATES, 'Waves');
  assert.equal(tickBody(once, STATES, 'Waves'), once);
});

test('assertBoxOnlyDiff: passes a tick and throws on any other change', () => {
  assert.doesNotThrow(() => assertBoxOnlyDiff('- [ ] #11 a\nx', '- [x] #11 a\nx'));
  assert.doesNotThrow(() => assertBoxOnlyDiff('- [x] #11 a', '- [ ] #11 a'));
  assert.throws(() => assertBoxOnlyDiff('- [ ] #11 a\nx', '- [x] #11 b\nx'), /outside its task-list boxes/);
  assert.throws(() => assertBoxOnlyDiff('- [ ] #11 a\nx', '- [ ] #11 a\r\nx'));
});

test('assertBoxOnlyDiff: throws on a line added or removed', () => {
  assert.throws(() => assertBoxOnlyDiff('- [ ] #11 a\nx', '- [x] #11 a\nx\ny'));
  assert.throws(() => assertBoxOnlyDiff('- [ ] #11 a\nx', '- [x] #11 a'));
});

test('childState: completed is done; not planned, duplicate, no reason and reopened-open are not done', () => {
  assert.equal(childState({ state: 'closed', state_reason: 'completed' }), 'done');
  assert.equal(childState({ state: 'closed', state_reason: 'not_planned' }), 'blocking');
  assert.equal(childState({ state: 'closed', state_reason: 'duplicate' }), 'blocking');
  assert.equal(childState({ state: 'closed', state_reason: null }), 'blocking');
  assert.equal(childState({ state: 'open', state_reason: null }), 'open');
});

const T1 = '2026-01-01T10:00:00Z';
const T2 = '2026-01-02T10:00:00Z';
const T3 = '2026-01-03T10:00:00Z';

test('verdictOf: the latest approver line wins, with its report path', () => {
  const comments = [
    { author: 'approver-one', approver: true, body: 'wave-review: fix', created_at: T1 },
    { author: 'approver-one', approver: true, body: 'Looks good.\nwave-review: ship report.md', created_at: T2 },
  ];
  assert.deepEqual(verdictOf(comments, []), { verdict: 'ship', ref: 'report.md' });
  comments.push({ author: 'approver-one', approver: true, body: 'wave-review: decision', created_at: T3 });
  assert.deepEqual(verdictOf(comments, []), { verdict: 'decision', ref: null });
});

test('verdictOf: a non-approver line is ignored, and wave-review: shipping does not match', () => {
  const comments = [
    { author: 'approver-one', approver: true, body: 'wave-review: fix', created_at: T1 },
    { author: 'reader-two', approver: false, body: 'wave-review: ship', created_at: T2 },
    { author: 'approver-one', approver: true, body: 'wave-review: shipping', created_at: T3 },
  ];
  assert.deepEqual(verdictOf(comments, []), { verdict: 'fix', ref: null });
  assert.deepEqual(verdictOf([{ approver: true, body: 'wave-review: shipping', created_at: T1 }], []), { verdict: 'pending' });
  assert.deepEqual(verdictOf([], []), { verdict: 'pending' });
});

test('verdictOf: a reopen after ship voids it, a reopen before it does not', () => {
  const ship = [{ author: 'approver-one', approver: true, body: 'wave-review: ship', created_at: T2 }];
  assert.deepEqual(verdictOf(ship, [{ number: 11, reopened_at: T3 }]), { verdict: 'pending' });
  assert.deepEqual(verdictOf(ship, [{ number: 11, reopened_at: T1 }]), { verdict: 'ship', ref: null });
});

test('parentState: no ship stays open; a blocking child blocks and is listed', () => {
  const done = [
    { number: 11, state: 'done' },
    { number: 12, state: 'done' },
  ];
  assert.equal(parentState({ kind: 'wave', children: done, verdict: { verdict: 'fix', ref: null } }).complete, false);
  const blocked = [
    { number: 11, state: 'done' },
    { number: 14, state: 'blocking' },
  ];
  const state = parentState({ kind: 'wave', children: blocked, verdict: { verdict: 'ship', ref: null } });
  assert.equal(state.complete, false);
  assert.deepEqual(state.blocking, [14]);
});

test('parentState: zero children never completes; a wave completes with all done and ship', () => {
  assert.equal(parentState({ kind: 'wave', children: [], verdict: { verdict: 'ship', ref: null } }).complete, false);
  assert.equal(parentState({ kind: 'campaign', children: [] }).complete, false);
  const done = [{ number: 11, state: 'done' }];
  assert.equal(parentState({ kind: 'wave', children: done, verdict: { verdict: 'ship', ref: null } }).complete, true);
});

test('parentState: a campaign completes with all waves done, and not with one blocking', () => {
  const waves = [
    { number: 20, state: 'done' },
    { number: 21, state: 'done' },
  ];
  assert.equal(parentState({ kind: 'campaign', children: waves }).complete, true);
  waves[1] = { number: 21, state: 'blocking' };
  assert.equal(parentState({ kind: 'campaign', children: waves }).complete, false);
});

test('progressText: pins the wave summary and the blocking line', () => {
  const packets = [
    { number: 11, state: 'done' },
    { number: 12, state: 'done' },
    { number: 13, state: 'open' },
    { number: 14, state: 'done' },
    { number: 15, state: 'open' },
  ];
  const pending = { verdict: 'pending' };
  assert.equal(
    progressText({ kind: 'wave', state: parentState({ kind: 'wave', children: packets, verdict: pending }), verdict: pending }),
    '3 of 5 packets done (#11, #12, #14); review verdict: pending.',
  );
  const blocked = [
    { number: 11, state: 'done' },
    { number: 14, state: 'blocking' },
  ];
  assert.equal(
    progressText({ kind: 'wave', state: parentState({ kind: 'wave', children: blocked, verdict: pending }), verdict: pending }),
    '1 of 2 packets done (#11); review verdict: pending.\n'
      + 'Blocked: #14 was closed as not planned. A maintainer resolves it by removing it from the sub-issues, reopening it and closing it as completed, or closing this wave by hand.',
  );
});

test('ROLLUP_MARKER: round trip with and without closed-by', () => {
  const open = ROLLUP_MARKER({ parent: 10 });
  assert.equal(open, '<!-- cimmeria-factory:rollup v=1 parent=10 -->');
  assert.deepEqual(parseRollupMarker(`Progress\n${open}`), { parent: 10, closedBy: false });
  const closed = ROLLUP_MARKER({ parent: 10, closedBy: true });
  assert.deepEqual(parseRollupMarker(closed), { parent: 10, closedBy: true });
  assert.equal(parseRollupMarker('no marker here'), null);
});
