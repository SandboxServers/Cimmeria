// Offline tests for the plan sweep: a dead planning run's status is stopped with RUN_DIED, and nothing else
// changes. The stub raw client answers reads from fixed tables and records every write.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSweep } from '../../cimmeria/plan/plan-sweep.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { parsePlanStatus } from '../../cimmeria/plan/status.mjs';
import { planStopText } from '../../cimmeria/plan/stops.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'factory-bot';
const POLICY = { botLogin: BOT };
// These tests set planning on in memory, whatever lane.json says.
const LIVE = { ...LANE, plan: { ...LANE.plan, enabled: true } };

const planMarker = (issue, run, state, stage = 'plan') =>
  `<!-- cimmeria-factory:plan v1 issue=${issue} gen=900 run=${run} state=${state} stage=${stage} -->\n\nFactory planning.`;
const buildMarker = (issue, run, state) =>
  `<!-- cimmeria-factory:code v1 issue=${issue} gen=900 run=${run} state=${state} round=0 pr=0 -->\n\nFactory build.`;

const comment = (id, login, body) => ({ id, user: { login }, body });

/**
 * Issues and comments for the fixture repo, and run answers by run id. A string answer is an error status.
 * `fresh` maps a comment id to the comment a re-read returns; `failComments` lists issues whose comments cannot be read.
 */
function stubRaw({ issues, comments, runs, fresh = {}, failComments = [] }) {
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
      if (m && failComments.includes(Number(m[1]))) throw new Error(`GET ${path} -> 500`);
      return m ? comments[m[1]] ?? [] : [];
    },
    gql: async () => ({}),
  };
  return { calls, raw: withLive(raw) };
}

const issue = (number, extra = {}) => ({ number, ...extra });

test('only the dead planning run is stopped with RUN_DIED; live, unreadable, done and forged are left alone', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  const { calls, raw } = stubRaw({
    issues: [issue(10), issue(11), issue(12), issue(13), issue(14), issue(15, { pull_request: {} })],
    comments: {
      10: [comment(1001, BOT, planMarker(10, 501, 'running', 'research'))],
      11: [comment(1101, BOT, planMarker(11, 502, 'running'))],
      12: [comment(1201, BOT, planMarker(12, 503, 'running')), comment(1202, BOT, planMarker(12, 503, 'done'))],
      13: [comment(1301, BOT, planMarker(13, 504, 'done'))],
      14: [comment(1401, 'someone-else', planMarker(14, 505, 'running'))],
    },
    runs: {
      501: { status: 'completed' },
      502: { status: 'in_progress' },
      503: { status: 'completed' },
      504: { status: 'completed' },
      505: { status: 'completed' },
    },
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, [{ issue: 10, code: 'RUN_DIED' }]);
  assert.equal(errors.mock.callCount(), 0);
  const writes = calls.filter((c) => c.method && c.method !== 'GET');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].method, 'PATCH');
  assert.equal(writes[0].path, '/repos/{repo}/issues/comments/1001');
  const fields = parsePlanStatus(writes[0].body.body);
  assert.deepEqual(
    { state: fields.state, issue: fields.issue, gen: fields.gen, run: fields.run, stage: fields.stage },
    { state: 'stopped', issue: 10, gen: 900, run: 501, stage: 'research' },
  );
  assert.ok(writes[0].body.body.includes(planStopText('RUN_DIED')));
  // The pull request listed as an issue is never read.
  assert.equal(calls.some((c) => c.path === '/repos/{repo}/issues/15/comments'), false);
});

test('a 404 planning run counts as dead', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(20)],
    comments: { 20: [comment(2001, BOT, planMarker(20, 601, 'running'))] },
    runs: {},
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, [{ issue: 20, code: 'RUN_DIED' }]);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 1);
});

test('a run that is unreadable is left alone and logged', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  const { calls, raw } = stubRaw({
    issues: [issue(21)],
    comments: { 21: [comment(2101, BOT, planMarker(21, 602, 'running'))] },
    runs: { 602: 500 },
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, []);
  assert.equal(errors.mock.callCount(), 1);
  assert.match(errors.mock.calls[0].arguments[0], /run 602/);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0);
});

test('a planning run that wrote its own stop during the sweep is not overwritten', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(16)],
    comments: { 16: [comment(1601, BOT, planMarker(16, 701, 'running'))] },
    runs: { 701: { status: 'completed' } },
    fresh: { 1601: comment(1601, BOT, planMarker(16, 701, 'done')) },
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, []);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0);
});

test('a pause or a switched-off code lane ends the sweep at the first write, with no change', async () => {
  for (const [name, value] of [['FACTORY_PAUSED', '1'], ['FACTORY_CODE', 'off']]) {
    const { calls, raw } = stubRaw({
      issues: [issue(20), issue(21)],
      comments: {
        20: [comment(2001, BOT, planMarker(20, 601, 'running'))],
        21: [comment(2101, BOT, planMarker(21, 602, 'running'))],
      },
      runs: { 601: { status: 'completed' }, 602: { status: 'completed' } },
    });
    raw.vars[name] = value;
    const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
    assert.deepEqual(changed, [], name);
    assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0, name);
    assert.equal(calls.some((c) => c.path === '/repos/{repo}/issues/21/comments'), false, name);
  }
});

test('a build status comment is never touched', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(30)],
    comments: { 30: [comment(3001, BOT, buildMarker(30, 801, 'running'))] },
    runs: { 801: { status: 'completed' } },
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, []);
  assert.equal(calls.filter((c) => c.method && c.method !== 'GET').length, 0);
});

test('one failing issue does not stop the next', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  const { calls, raw } = stubRaw({
    issues: [issue(40), issue(41)],
    comments: { 41: [comment(4101, BOT, planMarker(41, 901, 'running'))] },
    runs: { 901: { status: 'completed' } },
    failComments: [40],
  });
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: LIVE });
  assert.deepEqual(changed, [{ issue: 41, code: 'RUN_DIED' }]);
  assert.equal(errors.mock.callCount(), 1);
  assert.match(errors.mock.calls[0].arguments[0], /issue 40/);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 1);
});

test('a lane with planning switched off makes no request', async () => {
  const { calls, raw } = stubRaw({
    issues: [issue(50)],
    comments: { 50: [comment(5001, BOT, planMarker(50, 1001, 'running'))] },
    runs: { 1001: { status: 'completed' } },
  });
  const off = { ...LANE, plan: { ...LANE.plan, enabled: false } };
  const changed = await planSweep({ gh: codeClient(raw, 'sweep'), raw, policy: POLICY, lane: off });
  assert.deepEqual(changed, []);
  assert.deepEqual(calls, []);
});
