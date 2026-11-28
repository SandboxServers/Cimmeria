import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { poll, readCursor, writeCursor } from '../watch-lib.mjs';

const channelId = '100000000000000002';
const botId = '100000000000000009';
const human = { id: '100000000000000003', username: 'human', global_name: 'Human' };
const bot = { id: botId, username: 'daniel', bot: true };

function fakeChannel(initial) {
  const messages = [...initial];
  const calls = [];
  const request = async (path) => {
    calls.push(path);
    const url = new URL(path, 'https://example.invalid');
    assert.equal(url.pathname, `/channels/${channelId}/messages`);
    const limit = Number(url.searchParams.get('limit'));
    const after = url.searchParams.get('after');
    const page = after
      ? messages.filter((m) => BigInt(m.id) > BigInt(after)).slice(0, limit)
      : messages.slice(-limit);
    return page.reverse(); // Discord serializes newest first
  };
  return { messages, calls, request };
}
const msg = (n, author, content = `text ${n}`) => ({
  id: String(200000000000000000n + BigInt(n)),
  timestamp: '2026-01-01T00:00:00.000Z',
  content,
  author,
});
const stateFile = () => join(mkdtempSync(join(tmpdir(), 'watch-')), 'state.json');

test('first run adopts the newest message and reports nothing', async () => {
  const ch = fakeChannel([msg(1, human), msg(2, human)]);
  const file = stateFile();
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(r.messages, []);
  assert.equal(r.initialized, true);
  assert.equal(readCursor(file), msg(2, human).id);
});

test('returns only new messages from others, once (dedupe)', async () => {
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, human), msg(3, bot), msg(4, human, '   '), msg(5, human));
  const first = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(
    first.messages.map((m) => m.id),
    [msg(2, human).id, msg(5, human).id],
  );
  assert.equal(readCursor(file), msg(5, human).id);
  const second = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(second.messages, []);
});

test('own messages advance the cursor but never trigger', async () => {
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, bot));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(r.messages, []);
  assert.equal(readCursor(file), msg(2, bot).id);
});

test('flood guard keeps the newest and counts the skipped', async () => {
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  for (let n = 2; n <= 8; n += 1) ch.messages.push(msg(n, human));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file, maxMessages: 3 });
  assert.equal(r.messages.length, 3);
  assert.equal(r.skipped, 4);
  assert.equal(r.messages.at(-1).id, msg(8, human).id);
});

test('a corrupt state file is treated as first run', async () => {
  const file = stateFile();
  writeFileSync(file, '{not json');
  const ch = fakeChannel([msg(1, human)]);
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.equal(r.initialized, true);
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).cursor, msg(1, human).id);
});

test('a failed read leaves the cursor untouched', async () => {
  const file = stateFile();
  const ch = fakeChannel([msg(1, human)]);
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  await assert.rejects(
    poll({
      request: async () => {
        throw new Error('network');
      },
      channelId,
      botId,
      stateFile: file,
    }),
  );
  assert.equal(readCursor(file), msg(1, human).id);
});

test('a rewound cursor returns the same messages again', async () => {
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, human));
  const first = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.equal(first.previousCursor, msg(1, human).id);
  writeCursor(file, first.previousCursor);
  const again = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(again.messages.map((m) => m.id), [msg(2, human).id]);
});

test('messages from other bots never reach the agent', async () => {
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, { id: '100000000000000077', username: 'otherbot', bot: true }));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file });
  assert.deepEqual(r.messages, []);
});

test('a stranger flood cannot push an authorized request out of the batch', async () => {
  const stranger = { id: '100000000000000055', username: 'stranger' };
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, human, 'real request'));
  for (let n = 3; n <= 14; n += 1) ch.messages.push(msg(n, stranger));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file, maxMessages: 3, priorityIds: new Set([human.id]) });
  assert.equal(r.messages.length, 3);
  assert.ok(r.messages.some((m) => m.id === msg(2, human).id));
  assert.deepEqual(r.messages.map((m) => m.id), [...r.messages.map((m) => m.id)].sort());
});

test('the fallback lookup budget goes to authorized replies first, output stays in order', async () => {
  const stranger = { id: '100000000000000055', username: 'stranger' };
  const strangerTarget = '300000000000000001';
  const botTarget = '300000000000000002';
  const ch = fakeChannel([msg(1, human)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  // Each reply's target is outside the page, so it needs a fallback lookup to learn who it answers.
  const request = async (path) => {
    const id = path.match(/\/messages\/(\d+)$/)?.[1];
    if (!id) return ch.request(path);
    if (id === botTarget) return { id, author: bot };
    if (id === strangerTarget) return { id, author: stranger };
    throw new Error('unknown message');
  };
  for (let n = 2; n <= 12; n += 1) {
    ch.messages.push({ ...msg(n, stranger), message_reference: { message_id: strangerTarget } });
  }
  ch.messages.push({ ...msg(13, human, 'Daniel, status?'), message_reference: { message_id: botTarget } });
  const r = await poll({ request, channelId, botId, stateFile: file, priorityIds: new Set([human.id]), maxLookups: 1 });
  assert.equal(r.messages.length, 10);
  const authorized = r.messages.find((m) => m.id === msg(13, human).id);
  assert.equal(authorized.engaged, 'reply');
  assert.deepEqual(r.messages.map((m) => m.id), [...r.messages.map((m) => m.id)].sort());
});
