import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ackPost, appendEvent, drain, planPosts, sendMessageDelivered, validateEvent } from '../outbox-lib.mjs';

const ok = (o) => validateEvent({ kind: 'merged', title: 'NC-12 merged', ...o });
const files = () => {
  const d = mkdtempSync(join(tmpdir(), 'outbox-'));
  return { outboxFile: join(d, 's', 'o.jsonl'), stateFile: join(d, 'state.json') };
};
const ev = (title) => ({ ts: 't', source: 's', kind: 'merged', title, detail: '', refs: '' });

test('valid events pass and carry a timestamp', () => {
  const r = ok({ detail: 'tests green', refs: 'PR 2100' });
  assert.equal(r.ok, true);
  assert.ok(Date.parse(r.event.ts));
});

test('kind, title and length caps are enforced', () => {
  assert.equal(validateEvent({ kind: 'nope', title: 'x' }).ok, false);
  assert.equal(validateEvent({ kind: 'merged', title: '' }).ok, false);
  assert.equal(ok({ title: 'a'.repeat(101) }).ok, false);
  assert.equal(ok({ detail: 'ab '.repeat(134) }).ok, false); // 402 chars
  assert.equal(ok({ detail: 'ab '.repeat(133) }).ok, true); // trimmed, 398 chars
});

test('secrets, IPs, internal hosts and non-GitHub URLs are rejected', () => {
  for (const detail of [
    'host 10.1.2.3 is down',
    'token=abc123',
    'password: hunter2',
    'Bearer abcdefghijklmnop1234',
    'ghp_abcdefghijklmnopqrstu',
    `${'a'.repeat(24)}.${'b'.repeat(6)}.${'c'.repeat(27)}`,
    'deadbeef'.repeat(6),
    'see http://box.internal/x',
    'see https://example.com/a',
    'ssh cimmeria-colo',
  ]) assert.equal(ok({ detail }).ok, false, detail);
  assert.equal(ok({ detail: 'see https://github.com/o/r/pull/9' }).ok, true);
});

test('drain returns each event once and tracks a byte offset', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('one'));
  appendEvent(f.outboxFile, ev('two'));
  assert.deepEqual(drain(f).events.map((e) => e.title), ['one', 'two']);
  assert.deepEqual(drain(f).events, []);
  appendEvent(f.outboxFile, ev('three'));
  assert.deepEqual(drain(f).events.map((e) => e.title), ['three']);
});

test('a partial last line waits for its newline; a bad line is skipped', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('one'));
  appendFileSync(f.outboxFile, 'not json\n{"title":"par');
  assert.deepEqual(drain(f).events.map((e) => e.title), ['one']);
  appendFileSync(f.outboxFile, 'tial"}\n');
  assert.deepEqual(drain(f).events.map((e) => e.title), ['partial']);
});

test('rate guard defers events past the hourly budget, then folds them in', () => {
  const f = files();
  const t0 = new Date('2026-01-01T00:00:00Z');
  appendEvent(f.outboxFile, ev('a'));
  assert.equal(drain({ ...f, maxPostsPerHour: 1, now: t0 }).events.length, 1);
  appendEvent(f.outboxFile, ev('b'));
  const held = drain({ ...f, maxPostsPerHour: 1, now: new Date(t0.getTime() + 60_000) });
  assert.deepEqual([held.events.length, held.deferred], [0, true]);
  appendEvent(f.outboxFile, ev('c'));
  const later = drain({ ...f, maxPostsPerHour: 1, now: new Date(t0.getTime() + 3_700_000) });
  assert.deepEqual(later.events.map((e) => e.title), ['b', 'c']);
});

test('a truncated outbox restarts from zero', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('long-title-one'));
  drain(f);
  writeFileSync(f.outboxFile, `${JSON.stringify(ev('x'))}\n`);
  assert.deepEqual(drain(f).events.map((e) => e.title), ['x']);
  assert.ok(readFileSync(f.stateFile, 'utf8').includes('offset'));
});


test('a drained post stays pending across a restart until it is acked', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('one'));
  const first = drain(f);
  assert.equal(first.posts.length, 1);
  const id = first.posts[0].id;
  // A restart is a fresh drain: the offset has moved on, the post is still pending and no event repeats.
  const resumed = drain(f);
  assert.deepEqual([resumed.events, resumed.posts.map((p) => p.id)], [[], [id]]);
  ackPost(f.stateFile, id);
  assert.deepEqual(drain(f).posts, []);
});

test('no post carries more than three attachments', () => {
  const att = (n) => Array.from({ length: n }, (_, i) => `docs/a${n}-${i}.md`);
  const general = planPosts([{ ...ev('a'), attachments: att(2) }, { ...ev('b'), attachments: att(2) }]);
  assert.deepEqual(general.map((p) => [p.replyTo, p.events.map((e) => e.title)]), [[null, ['a']], [null, ['b']]]);
  const id = '100000000000000001';
  const followUp = planPosts([{ ...ev('c'), request: id, attachments: att(1) }, { ...ev('d'), request: id, attachments: att(3) }]);
  assert.deepEqual(followUp.map((p) => [p.replyTo, p.events.map((e) => e.title)]), [[id, ['c']], [id, ['d']]]);
});

test('a post holds at most 8 MB of attachments, so big files split into more posts', () => {
  const big = (title) => ({ ...ev(title), attachments: [`docs/${title}.md`], attachmentBytes: 4 * 1024 * 1024 });
  const posts = planPosts([big('a'), big('b'), big('c')]);
  assert.deepEqual(posts.map((p) => p.events.map((e) => e.title)), [['a', 'b'], ['c']]);
});

test('a send_message counts as delivered only with a non-error tool result', () => {
  const line = (msg) => JSON.stringify(msg);
  const use = (id, name = 'mcp__cimmeria-discord__send_message') => line({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input: {} }] } });
  const result = (id, isError) => line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'sent', is_error: isError }] } });
  assert.equal(sendMessageDelivered([use('t1'), result('t1', false)].join('\n')), true);
  assert.equal(sendMessageDelivered([use('t1'), result('t1', true)].join('\n')), false);
  assert.equal(sendMessageDelivered([use('t1'), result('other', false)].join('\n')), false);
  assert.equal(sendMessageDelivered(result('t1', false)), false);
  assert.equal(sendMessageDelivered(['not json', use('t2', 'Read'), result('t2', false)].join('\n')), false);
});
