import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reasonLine, droppedFields, appliedFields, queuedFor, modulesOf } from '../lib/recording.mjs';
import { parseLedger, runEntry, aggregate } from '../lib/scorecard.mjs';
import { cmdApply, applyVerify } from '../cli.mjs';
import { factoryBotLogin } from '../lib/config.mjs';

process.env.FACTORY_BOT_LOGIN = 'cimmeria-factory[bot]';
const BOT = factoryBotLogin();
const HEAD = 'abcdef1234567890abcdef1234567890abcdef12';
const MOVED = '1111111111112222222222223333333333334444';

// ---------- pure helpers ----------

test('a recorded reason is one line of at most 200 characters, with credentials and tokens redacted', () => {
  const text = `line one\n\n  line two https://bot:s3cret@github.com/o/r and ghp_abcdefghijklmnop ${'x'.repeat(300)}`;
  const r = reasonLine(text);
  assert.ok(!r.includes('\n'));
  assert.ok(r.length <= 200, `length ${r.length}`);
  assert.ok(!/s3cret/.test(r), 'the password in the URL is gone');
  assert.ok(!/ghp_abcdefghijklmnop/.test(r), 'the token is gone');
  assert.match(r, /https:\/\/\[redacted\]@github\.com/);
  assert.equal(reasonLine(undefined), '');
});

test('a dropped run is recorded as stale with its disposition and reason, not as a result', () => {
  const f = droppedFields('pull request #9 moved from abc to def while the agent ran');
  assert.equal(f.outcome, 'stale');
  assert.equal(f.dropped, 'pull request #9 moved from abc to def while the agent ran');
  assert.equal(f.disposition, 'dropped');
  assert.equal(f.disposition_reason, f.dropped);
  assert.ok(!('publish' in f), 'nothing was published');
});

test('an applied run records publish ok, or the ops that failed to publish', () => {
  const effects = [{ op: 'updateComment' }, { op: 'addLabels' }, { op: 'comment' }];
  assert.deepEqual(appliedFields(effects, ['updateComment', 'addLabels', 'comment'], false), { disposition: 'applied', publish: 'ok' });
  // addLabels threw: it and the never-attempted comment failed to publish
  assert.deepEqual(appliedFields(effects, ['updateComment'], true), { disposition: 'applied', publish: { failed: ['addLabels', 'comment'] } });
});

test('modulesOf names the Source modules a change touched, once each, sorted', () => {
  assert.deepEqual(modulesOf(['Source/SkidPatrolSkid/A.cpp', 'Source/SkidPatrolCore/B.h', 'Source/SkidPatrolSkid/C.cpp', 'docs/x.md']), ['SkidPatrolCore', 'SkidPatrolSkid']);
  assert.deepEqual(modulesOf([]), []);
});

// ---------- queued_s ----------

const silent = () => {};

/** A fake GitHub answering the two Actions reads queuedFor makes, with a settable job start. */
function actionsGh({ created = '2026-12-14T10:00:00Z', started = '2026-12-14T10:00:42Z', jobName = 'agent-windows (cpp-implementer)', fail = false, hang = false } = {}) {
  const gh = { calls: [] };
  gh.req = async (method, path) => {
    gh.calls.push(`${method} ${path}`);
    if (hang) return new Promise(() => {});
    if (fail) throw new Error('GET -> 503');
    if (/\/actions\/runs\/\d+$/.test(path)) return { id: 77, created_at: created };
    if (/\/actions\/runs\/\d+\/jobs/.test(path)) return { jobs: [{ name: jobName, started_at: started }] };
    throw new Error(`unexpected ${path}`);
  };
  return gh;
}

test('queued_s is the seconds from run creation to the agent job starting', async () => {
  const gh = actionsGh();
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh, log: silent }), 42);
  assert.ok(gh.calls.some((c) => /\/actions\/runs\/77\/jobs/.test(c)));
});

test('queued_s is null with no run id, and no call is made', async () => {
  const gh = actionsGh();
  assert.equal(await queuedFor({ runId: undefined, agent: 'cpp-implementer', gh, log: silent }), null);
  assert.equal(gh.calls.length, 0);
});

test('queued_s is null when the Actions lookup fails, and the run is not failed', async () => {
  const logs = [];
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh: actionsGh({ fail: true }), log: (m) => logs.push(m) }), null);
  assert.ok(logs.some((m) => /queued_s not recorded/.test(m)));
});

test('queued_s is null when the job started before the run was created', async () => {
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh: actionsGh({ started: '2026-12-14T09:59:00Z' }), log: silent }), null);
});

test('queued_s is null when the job cannot be found, and null with no client', async () => {
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh: actionsGh({ jobName: 'agent-windows (triage)' }), log: silent }), null);
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh: null, log: silent }), null);
});

test('queued_s gives up after its timeout rather than holding the job', async () => {
  const logs = [];
  const started = Date.now();
  assert.equal(await queuedFor({ runId: '77', agent: 'cpp-implementer', gh: actionsGh({ hang: true }), timeoutMs: 20, log: (m) => logs.push(m) }), null);
  assert.ok(Date.now() - started < 2000);
  assert.ok(logs.some((m) => /longer than/.test(m)));
});

// ---------- cmdApply and applyVerify against an in-memory GitHub ----------

/**
 * A small in-memory GitHub: issue comments (the bot's own posts are scorecards when they carry the tag), the pull
 * request's head, and any other write can be made to fail with `failOn(method, path)`.
 */
function fakeGh({ comments = [], headSha = HEAD, state = 'open', failOn = null } = {}) {
  let next = 100;
  const gh = {
    comments, calls: [], writes: [],
    async paged(path) {
      if (/\/comments$/.test(path)) return gh.comments.map((c) => ({ ...c }));
      return [];
    },
    async req(method, path, body) {
      gh.calls.push(`${method} ${path}`);
      if (method !== 'GET') gh.writes.push(`${method} ${path}`);
      if (failOn && failOn(method, path)) throw new Error(`${method} ${path} -> 500`);
      let m;
      if (method === 'GET' && /\/pulls\/\d+$/.test(path)) return { number: 9, state, draft: false, body: '', head: { ref: 'factory/issue-78', sha: headSha, repo: { full_name: 'o/r' } }, base: { repo: { full_name: 'o/r' } }, labels: [], user: { login: BOT }, created_at: '2026-12-14T00:00:00Z', merged_at: null, changed_files: 0, additions: 0, deletions: 0 };
      if (method === 'GET' && /\/issues\/\d+$/.test(path)) return { number: 3, title: 'Brief', body: '', labels: [], user: { login: BOT }, created_at: '2026-12-14T00:00:00Z', closed_at: null };
      if (method === 'GET') return {};
      if (method === 'POST' && (m = /\/issues\/(\d+)\/comments$/.exec(path))) {
        const c = { id: next++, user: { login: BOT }, body: body.body };
        gh.comments.push(c);
        return c;
      }
      if (method === 'PATCH' && (m = /\/issues\/comments\/(\d+)$/.exec(path))) {
        const c = gh.comments.find((x) => x.id === Number(m[1]));
        if (c) c.body = body.body;
        return c ?? {};
      }
      return {};
    },
  };
  return gh;
}

const cards = (gh) => gh.comments.filter((c) => /cimmeria-factory:scorecard/.test(c.body ?? ''));

/** A run folder with a result file (or not) and a run.json, and the wake for it. */
function runDir({ result = null, stop = null, run = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'apply-recording-'));
  if (result) writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
  if (stop) writeFileSync(join(dir, 'stop.json'), JSON.stringify(stop));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({
    agent: 'triage', model: 'haiku', effort: 'low', hop: 1, run_id: 77, outcome: 'result',
    started_at: '2026-12-14T10:00:00Z', wall_ms: 1000, model_calls: 1, cost_usd: 0.1, usage: {}, ...run,
  }));
  return dir;
}
const readRun = (dir) => JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
const TRIAGE = { kind: 'bug', labels: [], duplicate_of: null, needs_spec: false, summary: 'A stuck skid on the dock.' };

const issueWake = (extra = {}) => ({ agent: 'triage', hop: 1, round: 0, start: 50, subject: { type: 'issue', number: 3 }, ...extra });
const prWake = (extra = {}) => ({ agent: 'triage', hop: 1, round: 0, start: 50, subject: { type: 'pr', number: 9, headRef: 'factory/issue-78', headSha: HEAD }, ...extra });
const startComment = { id: 50, body: '**triage** started', user: { login: BOT } };

async function quietly(fn) {
  const log = console.log; const err = console.error;
  console.log = () => {}; console.error = () => {};
  try { return await fn(); } finally { console.log = log; console.error = err; }
}

test('a stale head drops the result: disposition dropped with its reason, outcome stale, only the start comment is updated', { skip: 'L4: apply\'s start-comment update and scorecard path is pilot-only (FR-31); internal test in FR-35' }, async () => {
  const dir = runDir({ result: TRIAGE });
  const gh = fakeGh({ comments: [{ ...startComment }], headSha: MOVED });
  await quietly(() => cmdApply({ wake: JSON.stringify(prWake()), result: join(dir, 'result.json'), agent: 'triage' }, { gh }));
  const run = readRun(dir);
  assert.equal(run.disposition, 'dropped');
  assert.match(run.disposition_reason, /moved from abcdef123456 to 111111111111/);
  assert.equal(run.outcome, 'stale');
  assert.notEqual(run.outcome, 'result');
  assert.ok(!('publish' in run));
  // the only write besides the scorecard is the start comment's update
  const nonCard = gh.writes.filter((w) => !/\/issues\/\d+\/comments$/.test(w));
  assert.deepEqual(nonCard, ['PATCH /repos/{repo}/issues/comments/50']);
  assert.equal(cards(gh).length, 1, 'the scorecard still counts the run');
  assert.equal(parseLedger(cards(gh)[0].body).runs[0].outcome, 'stale');
});

test('a normal apply records disposition applied and publish ok', { skip: 'L4: apply\'s start-comment update and scorecard path is pilot-only (FR-31); internal test in FR-35' }, async () => {
  const dir = runDir({ result: TRIAGE });
  const gh = fakeGh({ comments: [{ ...startComment }] });
  await quietly(() => cmdApply({ wake: JSON.stringify(issueWake()), result: join(dir, 'result.json'), agent: 'triage' }, { gh }));
  const run = readRun(dir);
  assert.equal(run.disposition, 'applied');
  assert.equal(run.publish, 'ok');
  assert.equal(run.outcome, 'result');
  assert.ok(gh.writes.includes('PATCH /repos/{repo}/issues/comments/50'), 'the start comment became the finished comment');
  assert.equal(parseLedger(cards(gh)[0].body).runs.length, 1);
});

test('a publish that fails part-way records the failed ops, writes the scorecard, and rethrows the original error', { skip: 'L4: apply\'s start-comment update and scorecard path is pilot-only (FR-31); internal test in FR-35' }, async () => {
  const dir = runDir({ result: TRIAGE });
  const gh = fakeGh({ comments: [{ ...startComment }], failOn: (method, path) => method === 'POST' && /\/labels$/.test(path) });
  await assert.rejects(
    quietly(() => cmdApply({ wake: JSON.stringify(issueWake()), result: join(dir, 'result.json'), agent: 'triage' }, { gh })),
    /POST .*\/labels -> 500/,
  );
  const run = readRun(dir);
  assert.equal(run.disposition, 'applied');
  assert.ok(run.publish && Array.isArray(run.publish.failed), 'publish records the failed ops');
  assert.ok(run.publish.failed.includes('addLabels'), `failed: ${run.publish.failed}`);
  assert.ok(!run.publish.failed.includes('updateComment'), 'the start comment landed before the failure');
  // the plan ran in order: the ops that landed are a prefix that stops before addLabels
  assert.equal(run.landed[0], 'updateComment');
  assert.ok(!run.landed.includes('addLabels'));
  assert.equal(run.publish.failed[0], 'addLabels');
  assert.equal(cards(gh).length, 1, 'the scorecard was written before the rethrow');
});

test('a stopped run records disposition none and no publish', async () => {
  const dir = runDir({ stop: { reason: 'budget exhausted' } });
  const gh = fakeGh({ comments: [{ ...startComment }] });
  await quietly(() => cmdApply({ wake: JSON.stringify(issueWake()), result: join(dir, 'result.json'), agent: 'triage' }, { gh }));
  const run = readRun(dir);
  assert.equal(run.disposition, 'none');
  assert.ok(!('publish' in run));
});

test('a dry run records nothing and writes nothing', async () => {
  const dir = runDir({ result: TRIAGE });
  const before = readFileSync(join(dir, 'run.json'), 'utf8');
  const gh = fakeGh({ comments: [{ ...startComment }] });
  await quietly(() => cmdApply({ wake: JSON.stringify(issueWake()), result: join(dir, 'result.json'), agent: 'triage', 'dry-run': true }, { gh }));
  assert.equal(readFileSync(join(dir, 'run.json'), 'utf8'), before);
  assert.equal(gh.calls.length, 0);
  assert.ok(!existsSync(join(dir, 'stop.json')));
});

test('verify on a stale head drops its result the same way: disposition dropped, outcome stale', async () => {
  const dir = runDir({ run: { agent: 'verify' } });
  const gh = fakeGh({ comments: [{ ...startComment }], headSha: MOVED });
  const w = { agent: 'verify', hop: 3, round: 0, start: 50, subject: { type: 'pr', number: 9, headRef: 'factory/issue-78', headSha: HEAD } };
  await quietly(() => applyVerify({ w, result: { status: 'captured' }, outDir: dir, ctxBase: { hop: 3, round: 0, subject: w.subject }, runUrl: undefined, dry: false, gh }));
  const run = readRun(dir);
  assert.equal(run.disposition, 'dropped');
  assert.match(run.disposition_reason, /moved/);
  assert.equal(run.outcome, 'stale');
  assert.ok(!('publish' in run));
  assert.deepEqual(gh.writes.filter((w) => !/\/issues\/\d+\/comments$/.test(w)), ['PATCH /repos/{repo}/issues/comments/50']);
});

// ---------- the #43 / #56 fixture ----------

test('the #43 and #56 hand count: 14 runs (5 + 9) and 11 model calls (5 + 6), split by agent', () => {
  const run = (n, agent, calls, k) => runEntry({ agent, model: 'sonnet', effort: 'high', hop: 1, run_id: n * 100 + k, outcome: 'result', started_at: `2026-12-14T0${k}:00:00Z`, wall_ms: 1000, model_calls: calls, cost_usd: 0.1, usage: {} });
  // #43: cpp-implementer 2 runs x 1 call, code-reviewer 2 x 1, test-engineer 1 x 1
  const i43 = { kind: 'pr', number: 43, facts: {}, ledger: { runs: [
    run(43, 'cpp-implementer', 1, 1), run(43, 'cpp-implementer', 1, 2),
    run(43, 'code-reviewer', 1, 3), run(43, 'code-reviewer', 1, 4),
    run(43, 'test-engineer', 1, 5),
  ], threads: [] } };
  // #56: code-reviewer 3 runs x 1 call, test-engineer 2 x 1, cpp-implementer 4 runs with 1 call in total
  const i56 = { kind: 'pr', number: 56, facts: {}, ledger: { runs: [
    run(56, 'code-reviewer', 1, 1), run(56, 'code-reviewer', 1, 2), run(56, 'code-reviewer', 1, 3),
    run(56, 'test-engineer', 1, 4), run(56, 'test-engineer', 1, 5),
    run(56, 'cpp-implementer', 1, 6), run(56, 'cpp-implementer', 0, 7), run(56, 'cpp-implementer', 0, 8), run(56, 'cpp-implementer', 0, 9),
  ], threads: [] } };
  const agg = aggregate([i43, i56]);
  assert.equal(agg.runs, 14);
  assert.equal(agg.total.calls, 11);
  // byAgent keys read "agent (model/effort)"; the fixture is all sonnet/high, so the agent name is the first word-group
  const by = Object.fromEntries(agg.byAgent.map((a) => [a.agent.replace(/ \(.*$/, ''), a]));
  assert.equal(by['cpp-implementer'].runs, 6);
  assert.equal(by['cpp-implementer'].calls, 3);
  assert.equal(by['code-reviewer'].runs, 5);
  assert.equal(by['code-reviewer'].calls, 5);
  assert.equal(by['test-engineer'].runs, 3);
  assert.equal(by['test-engineer'].calls, 3);
});

test('ledger entries written before the new fields still parse, and carry no queued_s or disposition', () => {
  const old = `<!-- cimmeria-factory:scorecard ${JSON.stringify({ v: 1, runs: [{ key: '1:1:triage:1', agent: 'triage', outcome: 'result', calls: 1, cost: 0.1, wall_s: 2 }] })} -->`;
  const runs = parseLedger(old).runs;
  assert.equal(runs.length, 1);
  assert.equal(runs[0].queued_s, undefined);
  assert.equal(runs[0].disposition, undefined);
  assert.equal(runs[0].publish, undefined);
});
