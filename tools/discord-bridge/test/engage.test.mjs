import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { drain, planPosts, validateEvent } from '../outbox-lib.mjs';
import { ambientRemaining, buildTurn, isDevRequest, isStatusQuestion, recordAmbient, requestState } from '../turn-lib.mjs';
import { engagement, poll } from '../watch-lib.mjs';

const channelId = '100000000000000002';
const botId = '100000000000000009';
const human = { id: '100000000000000003', username: 'human', global_name: 'Human' };
const bot = { id: botId, username: 'daniel', bot: true };
const id = (n) => String(200000000000000000n + BigInt(n));
const msg = (n, extra = {}) => ({ id: id(n), timestamp: '2026-01-01T00:00:00.000Z', content: `text ${n}`, author: human, ...extra });

/** REST-shaped channel: list endpoint plus single-message GET, as Discord returns them. */
function channel(initial) {
  const messages = [...initial];
  const gets = [];
  const request = async (path) => {
    const url = new URL(path, 'https://example.invalid');
    const single = new RegExp(`^/channels/${channelId}/messages/(\\d+)$`).exec(url.pathname);
    if (single) {
      gets.push(single[1]);
      const hit = messages.find((m) => m.id === single[1]);
      if (!hit) throw new Error('404');
      return hit;
    }
    assert.equal(url.pathname, `/channels/${channelId}/messages`);
    const limit = Number(url.searchParams.get('limit'));
    const after = url.searchParams.get('after');
    return (after ? messages.filter((m) => BigInt(m.id) > BigInt(after)).slice(0, limit) : messages.slice(-limit)).reverse();
  };
  return { messages, gets, request };
}
const stateFile = () => join(mkdtempSync(join(tmpdir(), 'engage-')), 'state.json');
async function pollNew(ch, ...fresh) {
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(...fresh);
  return poll({ request: ch.request, channelId, botId, stateFile: file });
}

// ---- engagement detector ----

test('engagement: mention, reply to the bot and persona name each engage; chatter does not', () => {
  assert.equal(engagement({ content: 'hi', mentionIds: [botId] }, botId), 'mention');
  assert.equal(engagement({ content: `<@${botId}> hi` }, botId), 'mention');
  assert.equal(engagement({ content: `<@!${botId}> hi` }, botId), 'mention');
  assert.equal(engagement({ content: 'ok', replyToAuthorId: botId }, botId), 'reply');
  assert.equal(engagement({ content: 'ok', replyToAuthorId: human.id }, botId), null);
  assert.equal(engagement({ content: 'thanks Daniel!' }, botId), 'name');
  assert.equal(engagement({ content: 'what do you think, Dr. Jackson?' }, botId), 'name');
  assert.equal(engagement({ content: 'dr jackson, status?' }, botId), 'name');
  assert.equal(engagement({ content: 'Danielle and danielson are people' }, botId), null);
  assert.equal(engagement({ content: 'mention of someone else', mentionIds: ['100000000000000044'] }, botId), null);
});

test('poll returns mentions as ids and flags a mention as engaged', async () => {
  const r = await pollNew(channel([msg(1)]), msg(2, { mentions: [bot] }), msg(3, { mentions: [human] }));
  assert.deepEqual(r.messages.map((m) => [m.mentionIds, m.engaged]), [[[botId], 'mention'], [[human.id], null]]);
});

test('poll resolves a reply from referenced_message', async () => {
  const r = await pollNew(
    channel([msg(1)]),
    msg(2, { message_reference: { message_id: id(1) }, referenced_message: { id: id(1), author: bot } }),
  );
  assert.equal(r.messages[0].replyTo, id(1));
  assert.equal(r.messages[0].replyToAuthorId, botId);
  assert.equal(r.messages[0].engaged, 'reply');
});

test('poll resolves a reply to the bot from the fetched page, then by one GET when needed', async () => {
  const ch = channel([msg(1), msg(2, { author: bot, content: 'bot post' })]);
  // referenced_message null (older than the page): one GET finds the bot as author.
  const old = await pollNew(ch, msg(3, { message_reference: { message_id: id(2) }, referenced_message: null }));
  assert.deepEqual([old.messages[0].engaged, ch.gets], ['reply', [id(2)]]);
  // Target inside the same page: no extra request.
  const ch2 = channel([msg(1)]);
  const file = stateFile();
  await poll({ request: ch2.request, channelId, botId, stateFile: file });
  ch2.messages.push(msg(2, { author: bot }), msg(3, { message_reference: { message_id: id(2) } }));
  const same = await poll({ request: ch2.request, channelId, botId, stateFile: file });
  assert.deepEqual([same.messages[0].engaged, ch2.gets], ['reply', []]);
});

test('a reply to a human, an unresolvable target and a forward are not engagement', async () => {
  const ch = channel([msg(1), msg(2)]);
  const r = await pollNew(
    ch,
    msg(3, { message_reference: { message_id: id(2) } }),
    msg(4, { message_reference: { message_id: '299999999999999999' } }), // deleted: GET fails
    msg(5, { message_reference: { message_id: id(2), type: 1 } }), // forward, not a reply
  );
  assert.deepEqual(r.messages.map((m) => m.engaged), [null, null, null]);
});

test('bot-authored messages never come back, even when they mention the bot', async () => {
  const r = await pollNew(channel([msg(1)]), msg(2, { author: bot, mentions: [bot], content: 'Daniel' }), msg(3, { author: { id: '100000000000000077', username: 'ob', bot: true }, content: 'Daniel' }));
  assert.deepEqual(r.messages, []);
});

test('a flood of chatter cannot push a direct question out of the batch', async () => {
  const ch = channel([msg(1)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  ch.messages.push(msg(2, { content: 'Daniel, status?' }));
  for (let n = 3; n <= 14; n += 1) ch.messages.push(msg(n, { author: { id: '100000000000000055', username: 's' } }));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file, maxMessages: 3 });
  assert.equal(r.messages.length, 3);
  assert.ok(r.messages.some((m) => m.id === id(2) && m.engaged === 'name'));
});

test('a stranger flood of engaged messages cannot push out an authorized request', async () => {
  const ch = channel([msg(1)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  const strangerAuthor = { id: '100000000000000055', username: 's' };
  ch.messages.push(msg(2, { content: 'please add a /time command' }));
  for (let n = 3; n <= 12; n += 1) ch.messages.push(msg(n, { author: strangerAuthor, content: 'Daniel hi' }));
  for (let n = 13; n <= 17; n += 1) ch.messages.push(msg(n, { author: strangerAuthor }));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file, maxMessages: 10, priorityIds: new Set([human.id]) });
  assert.equal(r.messages.length, 10);
  assert.ok(r.messages.some((m) => m.id === id(2)));
});

test('ten engaged strangers and chatter with no authorized author still honor the cap', async () => {
  const ch = channel([msg(1)]);
  const file = stateFile();
  await poll({ request: ch.request, channelId, botId, stateFile: file });
  const strangerAuthor = { id: '100000000000000055', username: 's' };
  for (let n = 2; n <= 11; n += 1) ch.messages.push(msg(n, { author: strangerAuthor, content: 'Daniel hi' }));
  for (let n = 12; n <= 16; n += 1) ch.messages.push(msg(n, { author: strangerAuthor }));
  const r = await poll({ request: ch.request, channelId, botId, stateFile: file, maxMessages: 10 });
  assert.equal(r.messages.length, 10);
});

// ---- request state and prompt ----

const allow = new Map([[human.id, 'human']]);
const stranger = '100000000000000055';
const m = (extra) => ({ id: id(1), authorId: human.id, author: 'Human', timestamp: 't', isBot: false, engaged: 'name', authorized: true, content: 'hello', ...extra });

test('request state is decided by the watcher: dev requests queue or wait for review', () => {
  assert.equal(requestState(m({ content: 'Daniel, please add a /time command' }), allow), 'queued-to-orchestrator');
  assert.equal(requestState(m({ authorId: stranger, content: 'Daniel, please add a /time command' }), allow), 'pending-maintainer-review');
  assert.equal(requestState(m({ content: 'Daniel, why does the cooked resync stall?' }), allow), 'researching');
  assert.equal(requestState(m({ content: 'Daniel, what port does the login server use?' }), allow), 'answering-now');
  assert.equal(requestState(m({ content: 'x'.repeat(300) }), allow), 'researching');
  assert.equal(isDevRequest('can you explain the fix for the ammo bug?'), false);
  assert.equal(isDevRequest('Fix the ammo bug'), true);
  assert.equal(isDevRequest('can you tell me how to build the server?'), false);
  assert.equal(isDevRequest('can you update me on status?'), false);
  assert.equal(isDevRequest('can you add a /time command?'), true);
});

test('an information clause after the request does not cancel it', () => {
  // The request is the first clause; "show me" only asks for the result of it.
  assert.equal(isDevRequest('Daniel, could you fix the login crash and show me the result?'), true);
  assert.equal(isDevRequest('Daniel, could you fix the login crash. Show me the result?'), true);
  // Informational questions with a dev verb in the main clause stay informational.
  assert.equal(isDevRequest('show me how to fix the login crash'), false);
  assert.equal(isDevRequest('Daniel, could you show me how to fix the login crash?'), false);
  // A greeting sentence before the request does not hide it.
  assert.equal(isDevRequest('Hi Daniel. Could you show me how to fix the login crash?'), false);
  assert.equal(isDevRequest('Thanks! Daniel, could you show me how to fix the login crash?'), false);
});

test('a dev verb in a secondary clause does not make an information question dev work', () => {
  assert.equal(isDevRequest('Daniel, could you explain the crash and show me how to fix it?'), false);
  assert.equal(isDevRequest('could you fix the crash and show me the result?'), true);
  // A dev verb in a later conjunct of a request is still the work asked for.
  assert.equal(isDevRequest('Daniel, could you look at the login crash and fix it?'), true);
  assert.equal(isDevRequest('Daniel, can you check the logs and then fix the crash'), true);
});

test('status questions are queued to the orchestrator for authorized askers only', () => {
  const q = 'Daniel, tell me the status of the active campaign: what is merged, what is unpushed, how long is left?';
  assert.equal(isStatusQuestion(q), true);
  assert.equal(requestState(m({ content: q }), allow), 'queued-to-orchestrator');
  assert.equal(requestState(m({ authorId: stranger, content: q }), allow), 'status-not-queued');
  assert.equal(requestState(m({ content: 'Daniel, what is the orchestrator doing right now?' }), allow), 'queued-to-orchestrator');
  assert.equal(requestState(m({ content: 'Daniel, can you update me on the campaign?' }), allow), 'queued-to-orchestrator');
  assert.equal(requestState(m({ content: 'Daniel, why does the cooked resync stall?' }), allow), 'researching');
  // A dev request that merely mentions status stays a dev request.
  assert.equal(isStatusQuestion('Daniel, please add a status command'), false);
  assert.equal(requestState(m({ content: 'Daniel, please add a status command' }), allow), 'queued-to-orchestrator');
  // The turn marks authorized status questions with a kind; unauthorized ones are not queued at all.
  const t = buildTurn({ messages: [m({ id: id(1), content: q }), m({ id: id(2), authorId: stranger, content: q })], botId, allowlist: allow, ambientRemaining: 0 });
  assert.deepEqual(t.direct.map((x) => [x.id, x.state, x.kind]), [[id(1), 'queued-to-orchestrator', 'status-question'], [id(2), 'status-not-queued', 'status-question']]);
  assert.match(t.prompt, /"state":"status-not-queued"/);
});

test('buildTurn: direct and ambient are separate blocks, ambient is capped at 10 and gated by budget', () => {
  const chatter = Array.from({ length: 14 }, (_, n) => m({ id: id(100 + n), engaged: null, content: `chat ${n}` }));
  const direct = m({ id: id(1), content: 'Daniel, what port is it on?' });
  const t = buildTurn({ messages: [direct, ...chatter], botId, allowlist: allow, ambientRemaining: 2 });
  assert.equal(t.direct.length, 1);
  assert.equal(t.ambient.length, 10);
  assert.equal(t.droppedAmbient, 4);
  assert.deepEqual(t.ambient.map((x) => x.id), chatter.slice(4).map((x) => x.id)); // newest kept
  assert.match(t.prompt, /<<<DATA\n.*"state":"answering-now".*\nDATA>>>/);
  assert.match(t.prompt, /<<<AMBIENT\n.*\nAMBIENT>>>/);
  const none = buildTurn({ messages: [direct, ...chatter], botId, allowlist: allow, ambientRemaining: 0 });
  assert.equal(none.ambient.length, 0);
  assert.doesNotMatch(none.prompt, /<<<AMBIENT/);
  assert.equal(none.skip, false);
  assert.equal(buildTurn({ messages: chatter, botId, allowlist: allow, ambientRemaining: 0 }).skip, true);
  assert.equal(buildTurn({ messages: [], botId, allowlist: allow, ambientRemaining: 3 }).skip, true);
});

test('ambient cap: default 3 per rolling hour, config in the state dir, over-cap replies are not counted', () => {
  const dir = mkdtempSync(join(tmpdir(), 'amb-'));
  const t0 = new Date('2026-01-01T00:00:00Z');
  const ids = [id(1), id(2), id(3), id(4), id(5)];
  assert.equal(ambientRemaining(dir, t0), 3);
  const out = ids.map((x) => `AMBIENT ${x}`).join('\n') + `\nAMBIENT ${id(99)}`; // an unknown id is ignored
  assert.deepEqual(recordAmbient({ stateDir: dir, agentOutput: out, ambientIds: ids, now: t0 }), { named: 5, counted: 3, overCap: 2 });
  assert.equal(ambientRemaining(dir, new Date(t0.getTime() + 60_000)), 0);
  assert.equal(ambientRemaining(dir, new Date(t0.getTime() + 3_700_000)), 3); // window rolled
  writeFileSync(join(dir, 'ambient-config.json'), JSON.stringify({ maxPerHour: 5 }));
  assert.equal(ambientRemaining(dir, new Date(t0.getTime() + 60_000)), 2);
  writeFileSync(join(dir, 'ambient-config.json'), '{"maxPerHour":-1}');
  assert.equal(ambientRemaining(dir, new Date(t0.getTime() + 60_000)), 0); // invalid falls back to 3, 3 used
});

// ---- turn.mjs end to end (real node child, temp repo root, no network) ----

test('turn.mjs prepare queues authorized and unauthorized dev requests before the agent runs, once', () => {
  const root = mkdtempSync(join(tmpdir(), 'turn-'));
  mkdirSync(join(root, '.claude', 'state'), { recursive: true });
  writeFileSync(join(root, '.claude', 'state', 'discord-authorized.json'), JSON.stringify([{ id: human.id, handle: 'human' }]));
  const pollFile = join(root, 'poll.json');
  const messages = [
    m({ id: id(1), content: 'Daniel, please add a /time command' }),
    m({ id: id(2), authorId: stranger, authorized: false, content: 'Daniel, please fix the lag' }),
    m({ id: id(3), content: 'Daniel, what is the login port?' }),
  ];
  writeFileSync(pollFile, JSON.stringify({ botId, skipped: 0, messages }));
  const run = () => JSON.parse(execFileSync(process.execPath, [join(import.meta.dirname, '..', 'turn.mjs'), 'prepare', pollFile], { env: { ...process.env, DISCORD_REPO_ROOT: root }, encoding: 'utf8' }));
  const first = run();
  assert.equal(first.queued, 2);
  const queue = readFileSync(join(root, '.claude', 'state', 'discord-requests.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(queue.map((e) => [e.message_id, e.status]), [[id(1), 'new'], [id(2), 'unauthorized']]);
  assert.match(first.prompt, /queued-to-orchestrator/);
  assert.match(first.prompt, /pending-maintainer-review/);
  assert.equal(run().queued, 0); // a replayed turn does not duplicate
  assert.equal(existsSync(join(root, '.discord-watch', 'ambient-state.json')), false);
});

// ---- request ref on outbox events ----

test('outbox events carry a validated request ref and the follow-up replies to it', () => {
  assert.equal(validateEvent({ kind: 'merged', title: 'x', request: 'nope' }).ok, false);
  const ok = validateEvent({ kind: 'merged', title: 'NC-12 merged', request: id(7) });
  assert.equal(ok.ok, true);
  assert.equal(ok.event.request, id(7));
  assert.equal(validateEvent({ kind: 'merged', title: 'x' }).event.request, '');
  const e = (title, request = '') => ({ title, request });
  const posts = planPosts([e('a', id(7)), e('b'), e('c', id(7)), e('d', id(8))]);
  assert.deepEqual(posts.map((p) => [p.replyTo, p.events.map((x) => x.title)]), [[id(7), ['a', 'c']], [id(8), ['d']], [null, ['b']]]);
  const many = planPosts(Array.from({ length: 6 }, (_, n) => e(`r${n}`, id(10 + n))), { maxReplies: 4 });
  assert.equal(many.filter((p) => p.replyTo).length, 4);
  assert.deepEqual(many.at(-1), { replyTo: null, events: [e('r4', id(14)), e('r5', id(15))] });
  assert.deepEqual(planPosts([{ title: 'bad', request: 'x' }]).map((p) => p.replyTo), [null]);
  // Each planned post counts against the hourly budget, not the batch as one.
  const dir = mkdtempSync(join(tmpdir(), 'outbox-'));
  const outboxFile = join(dir, 'outbox.jsonl');
  const stateFile = join(dir, 'state.json');
  writeFileSync(outboxFile, [e('a', id(7)), e('d', id(8))].map((x) => JSON.stringify(x)).join('\n') + '\n');
  drain({ outboxFile, stateFile });
  assert.equal(JSON.parse(readFileSync(stateFile, 'utf8')).posts.length, 2);
});

// ---- status question round trip: queue entry, orchestrator status-reply, threaded post ----

test('a status question is queued as kind status-question and its status-reply threads under it', () => {
  assert.equal(validateEvent({ kind: 'status-reply', title: 'x' }).ok, false); // needs the request id
  assert.equal(validateEvent({ kind: 'status-reply', title: 'Campaign status', request: id(1) }).ok, true);
  const root = mkdtempSync(join(tmpdir(), 'status-'));
  mkdirSync(join(root, '.claude', 'state'), { recursive: true });
  writeFileSync(join(root, '.claude', 'state', 'discord-authorized.json'), JSON.stringify([{ id: human.id, handle: 'human' }]));
  const pollFile = join(root, 'poll.json');
  const q = 'Daniel, what is the status of the campaign and what is unpushed?';
  writeFileSync(pollFile, JSON.stringify({ botId, skipped: 0, messages: [m({ id: id(1), content: q }), m({ id: id(2), authorId: stranger, authorized: false, content: q })] }));
  const env = { ...process.env, DISCORD_REPO_ROOT: root };
  const prep = JSON.parse(execFileSync(process.execPath, [join(import.meta.dirname, '..', 'turn.mjs'), 'prepare', pollFile], { env, encoding: 'utf8' }));
  assert.equal(prep.queued, 1); // the unauthorized asker is not queued
  const queue = readFileSync(join(root, '.claude', 'state', 'discord-requests.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(queue.map((e) => [e.message_id, e.status, e.kind]), [[id(1), 'new', 'status-question']]);
  const notify = join(import.meta.dirname, '..', 'notify.mjs');
  const sent = execFileSync(process.execPath, [notify, '--kind', 'status-reply', '--request', id(1), '--title', 'Campaign status', '--detail', 'Two branches unpushed.'], { env, encoding: 'utf8' });
  assert.equal(sent.trim(), 'queued');
  const drained = JSON.parse(execFileSync(process.execPath, [join(import.meta.dirname, '..', 'outbox.mjs')], { env, encoding: 'utf8' }));
  assert.deepEqual(drained.posts.map((p) => [p.replyTo, p.events.map((x) => x.kind)]), [[id(1), ['status-reply']]]);
  assert.equal(drained.posts[0].requestText, q);
});
