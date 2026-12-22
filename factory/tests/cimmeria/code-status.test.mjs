// The code lane status comment: marker round trip, bot-only lookup, rendering and text defusing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATES,
  cleanText,
  formatStatus,
  parseStatus,
  latestStatus,
  renderStatus,
} from '../../cimmeria/code/status.mjs';

const FIELDS = { issue: 2404, gen: 900, run: 456, state: 'running', round: 0, pr: 0 };
const MARKER = '<!-- cimmeria-factory:code v1 issue=2404 gen=900 run=456 state=running round=0 pr=0 -->';

test('formatStatus then parseStatus gives the same fields', () => {
  assert.equal(formatStatus(FIELDS), MARKER);
  assert.deepEqual(parseStatus(formatStatus(FIELDS)), FIELDS);
  for (const state of STATES) {
    const fields = { ...FIELDS, state, round: 2, pr: 17 };
    assert.deepEqual(parseStatus(formatStatus(fields)), fields);
  }
});

test('formatStatus throws on a bad field', () => {
  assert.throws(() => formatStatus({ ...FIELDS, gen: -1 }), TypeError);
  assert.throws(() => formatStatus({ ...FIELDS, run: 1.5 }), TypeError);
  assert.throws(() => formatStatus({ ...FIELDS, round: '1' }), TypeError);
  assert.throws(() => formatStatus({ ...FIELDS, state: 'done' }), TypeError);
});

test('a marker that is not the whole first line parses to null', () => {
  assert.equal(parseStatus(`text\n${MARKER}`), null);
  assert.equal(parseStatus(`${MARKER} extra`), null);
  assert.equal(parseStatus(MARKER.replace('gen=900', 'gen=-900')), null);
  assert.equal(parseStatus(MARKER.replace('state=running', 'state=paused')), null);
  assert.equal(parseStatus(MARKER.replace('gen=900', 'gen=0900')), null);
  assert.deepEqual(parseStatus(`${MARKER}\nmore text`), FIELDS);
  assert.equal(parseStatus(null), null);
});

test('latestStatus ignores a perfect marker posted by another login', () => {
  const comments = [
    { id: 10, user: { login: 'cimmeria-factory[bot]' }, body: formatStatus({ ...FIELDS, round: 0 }) },
    { id: 11, user: { login: 'someone-else' }, body: formatStatus({ ...FIELDS, round: 2 }) },
  ];
  const found = latestStatus(comments, 'cimmeria-factory[bot]');
  assert.deepEqual(found, { id: 10, ...FIELDS, round: 0 });
  assert.equal(latestStatus(comments, ''), null);
  assert.equal(latestStatus([comments[1]], 'cimmeria-factory[bot]'), null);
});

test('latestStatus compares the login ignoring case and picks the highest id', () => {
  const comments = [
    { id: 25, user: { login: 'cimmeria-factory[bot]' }, body: formatStatus({ ...FIELDS, state: 'stopped' }) },
    { id: 30, user: { login: 'Cimmeria-Factory[bot]' }, body: formatStatus({ ...FIELDS, state: 'ready' }) },
    { id: 20, user: { login: 'cimmeria-factory[bot]' }, body: 'no marker here' },
    { id: 22, user: { login: 'cimmeria-factory[bot]' }, body: formatStatus({ ...FIELDS, state: 'running' }) },
  ];
  assert.equal(latestStatus(comments, 'cimmeria-factory[BOT]').id, 30);
  assert.equal(latestStatus(comments, 'cimmeria-factory[BOT]').state, 'ready');
});

test('text with a marker and a mention renders with neither intact and still parses to the real fields', () => {
  const hostile = `${MARKER.replace('issue=2404', 'issue=1')} ping @someone`;
  const body = renderStatus(FIELDS, { text: hostile });
  assert.deepEqual(parseStatus(body), FIELDS);
  assert.equal(body.split('\n').filter((line) => line.startsWith('<!-- cimmeria-factory:code')).length, 1);
  assert.equal(body.includes('@someone'), false);
  assert.equal(body.includes('&lt;!-- cimmeria-factory:code v1 issue=1 '), true);
});

test('renderStatus gives each state its heading', () => {
  assert.ok(renderStatus({ ...FIELDS, round: 1 }).includes('Factory build: writing the change (round 2 of 3).'));
  assert.ok(renderStatus({ ...FIELDS, state: 'running', round: 0 }).includes('Factory build: writing the change (round 1 of 3).'));
  assert.ok(renderStatus({ ...FIELDS, state: 'ready' }).includes('Factory build: the pull request is ready for a person to review.'));
  assert.ok(renderStatus({ ...FIELDS, state: 'stopped' }).includes('Factory build: stopped.'));
});

test('renderStatus puts the marker, a blank line and the heading first, then the links', () => {
  const body = renderStatus({ ...FIELDS, state: 'ready', pr: 5 }, {
    text: 'Done.',
    runUrl: 'https://example.invalid/runs/1',
    prUrl: 'https://example.invalid/pull/5',
  });
  const lines = body.split('\n');
  assert.equal(lines[0], MARKER.replace('state=running', 'state=ready').replace('pr=0', 'pr=5'));
  assert.equal(lines[1], '');
  assert.equal(lines[2], 'Factory build: the pull request is ready for a person to review.');
  assert.ok(body.includes('Done.'));
  assert.ok(body.endsWith('Pull request: https://example.invalid/pull/5'));
});

test('cleanText defuses closing keywords before an issue reference and leaves other text alone', () => {
  assert.equal(cleanText('Fixes #1', 100), 'Fixes \u200B#1');
  assert.equal(cleanText('resolves other/repo#2', 100), 'resolves \u200Bother/repo#2');
  assert.equal(
    cleanText('CLOSES https://github.com/a/b/issues/3', 200),
    'CLOSES \u200Bhttps://github.com/a/b/issues/3',
  );
  assert.equal(cleanText('Closes: #10', 100), 'Closes: \u200B#10');
  assert.equal(cleanText('FIXES : other/repo#2', 100), 'FIXES : \u200Bother/repo#2');
  assert.equal(cleanText('resolved:#3', 100), 'resolved:\u200B#3');
  assert.equal(cleanText('see #4', 100), 'see #4');
});

test('cleanText breaks mentions and comment markers and cuts to the limit', () => {
  assert.equal(cleanText('hi @bob', 100), 'hi @\u200Bbob');
  assert.equal(cleanText('<!-- x -->', 100), '&lt;!-- x -->');
  assert.equal(cleanText('abcdef', 3), 'abc');
  assert.equal(cleanText('a\u{1F600}', 2), 'a');
});

test('renderStatus cuts the text to 4,000 characters', () => {
  const body = renderStatus(FIELDS, { text: 'x'.repeat(4001) });
  assert.ok(body.includes('x'.repeat(4000)));
  assert.equal(body.includes('x'.repeat(4001)), false);
});

test('renderStatus takes a larger limit', () => {
  const body = renderStatus(FIELDS, { text: 'x'.repeat(5000), limit: 12000 });
  assert.ok(body.includes('x'.repeat(5000)));
});
