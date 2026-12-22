// Tests for the refusal cleanup (R4-67): a lane's new refusal replaces its older ones, and nothing else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oldRefusals, postRefusal, refusalBody, refusalMarker } from '../../cimmeria/code/refusal.mjs';
import { LiveStop } from '../../cimmeria/code/live.mjs';

const BOT = 'factory-bot';

/**
 * A fake gh. Each write and each read is recorded in `log`: a write as { method, path, body, bound }, a read as
 * { read }. `answer` is what a POST returns; `deleteError` makes every DELETE throw; `postError` makes the POST throw.
 */
function fakeGh({ comments = [], answer = { id: 900 }, deleteError, postError, log = [] } = {}, bound = {}) {
  return {
    repo: 'fixture/cimmeria',
    req: async (method, path, body) => {
      log.push({ method, path, body, bound });
      if (method === 'POST' && postError) throw postError;
      if (method === 'POST') return answer;
      if (deleteError) throw deleteError;
      return undefined;
    },
    paged: async (path) => {
      log.push({ read: path });
      return comments;
    },
    bind: (more) => fakeGh({ comments, answer, deleteError, postError, log }, { ...bound, ...more }),
  };
}

/** A refusal by the bot of one lane, as the lane writes it. */
const refusal = (id, lane = 'build', { login = BOT, text = 'Old reason.' } = {}) => ({
  id, user: { login }, body: refusalBody(lane, text),
});

const post = (gh, lane = 'build', botLogin = BOT) => postRefusal({ gh, issue: 5, lane, text: 'New reason.', botLogin });

test('the body is the text first, then the marker as the last line', () => {
  assert.equal(refusalBody('build', 'Stopped.'), `Stopped.\n\n${refusalMarker('build')}`);
  assert.equal(refusalMarker('plan'), '<!-- cimmeria-factory:refusal lane=plan -->');
});

test('a new refusal deletes the lane\'s older refusal, bound to its id', async () => {
  const log = [];
  await post(fakeGh({ comments: [refusal(801)], log }));
  assert.equal(log[0].method, 'POST');
  assert.equal(log[0].path, '/repos/{repo}/issues/5/comments');
  assert.equal(log[0].body.body, refusalBody('build', 'New reason.'));
  assert.deepEqual(log[1], { read: '/repos/{repo}/issues/5/comments' });
  assert.equal(log[2].method, 'DELETE');
  assert.equal(log[2].path, '/repos/{repo}/issues/comments/801');
  assert.deepEqual(log[2].bound, { refusalId: 801 });
  assert.equal(log.length, 3);
});

test('other comments stay: another lane, a person, a marker not on the last line, a status and the new ids', async () => {
  const log = [];
  const comments = [
    refusal(802, 'plan'),
    refusal(803, 'build', { login: 'ann' }),
    { id: 804, user: { login: BOT }, body: `${refusalMarker('build')}\n\nSome text.` },
    { id: 805, user: { login: BOT }, body: 'Factory build.\n\n<!-- cimmeria-factory:code v1 issue=5 gen=12 run=300 state=running round=0 pr=0 -->' },
    refusal(900),
    refusal(901),
  ];
  await post(fakeGh({ comments, log }));
  assert.equal(log.some((e) => e.method === 'DELETE'), false);
});

test('a login in another case, and a marker line ending in CRLF, still match', () => {
  const comments = [{ id: 810, user: { login: 'FACTORY-BOT' }, body: `Old.\r\n\r\n${refusalMarker('build')}\r\n` }];
  assert.deepEqual(oldRefusals(comments, { botLogin: BOT, lane: 'build', newId: 900 }), [810]);
});

test('seven older refusals: only the newest five are deleted, newest first', async () => {
  const log = [];
  const comments = [701, 702, 703, 704, 705, 706, 707].map((id) => refusal(id));
  await post(fakeGh({ comments, log }));
  const deleted = log.filter((e) => e.method === 'DELETE').map((e) => e.path);
  assert.deepEqual(deleted, [707, 706, 705, 704, 703].map((id) => `/repos/{repo}/issues/comments/${id}`));
});

test('a failed cleanup does not reject, and neither does a live pause', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const err of [new Error('boom'), new LiveStop({ code: 'PAUSED', reason: 'x' })]) {
    const gh = fakeGh({ comments: [refusal(801)], deleteError: err });
    assert.equal(await post(gh), undefined);
  }
});

test('a failed refusal POST still rejects, with no read and no delete', async () => {
  const log = [];
  await assert.rejects(post(fakeGh({ comments: [refusal(801)], postError: new Error('post failed'), log })), /post failed/);
  assert.equal(log.length, 1);
  assert.equal(log[0].method, 'POST');
});

test('a POST answer with no id, or an empty bot login, reads and deletes nothing', async () => {
  const noId = [];
  await post(fakeGh({ comments: [refusal(801)], answer: {}, log: noId }));
  assert.equal(noId.length, 1);
  const noBot = [];
  await post(fakeGh({ comments: [refusal(801)], log: noBot }), 'build', '');
  assert.equal(noBot.length, 1);
});
