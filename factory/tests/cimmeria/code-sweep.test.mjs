// Offline tests for the sweep: a dead build's status is stopped with RUN_DIED, and nothing else
// changes. The stub raw client answers reads from fixed tables and records every write.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sweep } from '../../cimmeria/code/sweep.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { parseStatus } from '../../cimmeria/code/status.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'factory-bot';
const POLICY = { botLogin: BOT };
// These tests set the switch on in memory, whatever lane.json says.
const LIVE = { ...LANE, enabled: true };

const marker = (issue, run, state, pr = 0) =>
  `<!-- cimmeria-factory:code v1 issue=${issue} gen=900 run=${run} state=${state} round=0 pr=${pr} -->\n\nFactory build.`;

const comment = (id, login, body) => ({ id, user: { login }, body });

/**
 * Issues and comments for the fixture repo, and run answers by run id. A string answer is an error status.
 * `fresh` maps a comment id to the comment a re-read returns; other comment reads return the listed one.
 */
function stubRaw({ issues, comments, runs, fresh = {} }) {
  const calls = [];
  const raw = {
    repo: 'fixture/cimmeria',
    req: async (method, path, body) => {
      calls.push({ method, path, body });
      const one = /\/issues\/comments\/(\d+)$/.exec(path);
      if (method === 'GET' && one) {
        const id = Number(one[1]);
        return fresh[id] ?? Object.values(comments).flat().find((c) => c.id === id);
      }
      const run = /\/actions\/runs\/(\d+)$/.exec(path);
      if (method === 'GET' && run) {
        const answer = runs[run[1]];
        if (answer === undefined) throw Object.assign(new Error('GET not found -> 404'), { status: 404 });
        if (typeof answer === 'number') throw Object.assign(new Error(`GET -> ${answer}`), { status: answer });
        return answer;
      }
      return { ok: true };
    },
    paged: async (path) => {
      calls.push({ kind: 'paged', path });
      if (path.startsWith('/repos/{repo}/issues?')) return issues;
      const m = /\/issues\/(\d+)\/comments$/.exec(path);
      return m ? comments[m[1]] ?? [] : [];
    },
    gql: async () => ({}),
  };
  return { calls, raw: withLive(raw) };
}

const issue = (number, extra = {}) => ({ number, ...extra });

test('only the dead build is stopped with RUN_DIED; live, unreadable, ready and forged are left alone', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  const { calls, raw } = stubRaw({
    issues: [issue(10), issue(11), issue(12), issue(13), issue(14), issue(15, { pull_request: {} })],
    comments: {
      10: [comment(1001, BOT, marker(10, 501, 'running'))],
      11: [comment(1101, BOT, marker(11, 502, 'running'))],
      12: [comment(1201, BOT, marker(12, 503, 'running'))],
      13: [comment(1301, BOT, marker(13, 504, 'ready', 21))],
      14: [comment(1401, 'someone-else', marker(14, 505, 'running'))],
    },
    runs: {
      501: { status: 'completed' },
      502: { status: 'in_progress' },
      503: 500,
      504: { status: 'completed' },
      505: { status: 'completed' },
    },
  });
  const gh = codeClient(raw, 'sweep');
  const changed = await sweep({ gh, raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, [{ issue: 10, code: 'RUN_DIED' }]);
  assert.equal(errors.mock.callCount(), 1);
  assert.match(errors.mock.calls[0].arguments[0], /run 503/);
  const writes = calls.filter((c) => c.method && c.method !== 'GET');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].method, 'PATCH');
  assert.equal(writes[0].path, '/repos/{repo}/issues/comments/1001');
  const fields = parseStatus(writes[0].body.body);
  assert.deepEqual(
    { state: fields.state, issue: fields.issue, gen: fields.gen, run: fields.run, round: fields.round, pr: fields.pr },
    { state: 'stopped', issue: 10, gen: 900, run: 501, round: 0, pr: 0 },
  );
  assert.match(writes[0].body.body, /stopped/);
  // The pull request listed as an issue is never read.
  assert.equal(calls.some((c) => c.path === '/repos/{repo}/issues/15/comments'), false);
});

test('a 404 run counts as dead', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(20)],
    comments: { 20: [comment(2001, BOT, marker(20, 601, 'running'))] },
    runs: {},
  });
  const changed = await sweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, [{ issue: 20, code: 'RUN_DIED' }]);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 1);
});

test('a run that wrote its own stop during the sweep is not overwritten', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(16)],
    comments: { 16: [comment(1601, BOT, marker(16, 701, 'running'))] },
    runs: { 701: { status: 'completed' } },
    fresh: { 1601: comment(1601, BOT, marker(16, 701, 'ready', 21)) },
  });
  const changed = await sweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, []);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0);
});

test('a pause or a switched-off code lane ends the sweep at the first write, with no change', async () => {
  for (const [name, value] of [['FACTORY_PAUSED', '1'], ['FACTORY_CODE', 'off']]) {
    const { calls, raw } = stubRaw({
      issues: [issue(20), issue(21)],
      comments: {
        20: [comment(2001, BOT, marker(20, 601, 'running'))],
        21: [comment(2101, BOT, marker(21, 602, 'running'))],
      },
      runs: { 601: { status: 'completed' }, 602: { status: 'completed' } },
    });
    raw.vars[name] = value;
    const changed = await sweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
    assert.deepEqual(changed, [], name);
    assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0, name);
    assert.equal(calls.some((c) => c.path === '/repos/{repo}/issues/21/comments'), false, name);
  }
});

test('a switched-off lane ends the sweep before any read', async () => {
  const { calls, raw } = stubRaw({ issues: [issue(30)], comments: {}, runs: {} });
  const changed = await sweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: { ...LIVE, enabled: false } });
  assert.deepEqual(changed, []);
  assert.deepEqual(calls, []);
});
