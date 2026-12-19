import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { finalizeRun, readState, landedDetail, outcomeBody, telemetryFor, expiryDate } from '../lib/finalize.mjs';
import { parseLedger } from '../lib/scorecard.mjs';
import { STATUS } from '../lib/config.mjs';

const BOT = 'cimmeria-factory[bot]';
process.env.FACTORY_BOT_LOGIN = BOT;

const NOW = new Date('2026-12-16T10:00:00Z');
const ENV = { GITHUB_RUN_ID: '777', GITHUB_RUN_ATTEMPT: '1', GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'o/r' };
const WAKE = { agent: 'cpp-implementer', hop: 2, round: 3, event: 'issues.labeled', start: 55, subject: { type: 'issue', number: 88 } };
const GOOD = { status: 'ready', branch: 'factory/issue-88', title: 'Finalizer', body_markdown: 'Done.' };
const PLACEHOLDER = { id: 55, user: { login: BOT }, body: '⏳ **cpp-implementer** started' };

/** A tiny in-memory GitHub: comments, statuses, and an optional outage that fails every call. */
function fakeGh({ comments = [], failing = false } = {}) {
  let next = 100;
  const gh = {
    comments, calls: [], statuses: [],
    async paged(path) {
      if (failing) throw new Error('GitHub is down');
      if (/\/comments$/.test(path)) return gh.comments.map((c) => ({ ...c }));
      throw new Error(`paged ${path}`);
    },
    async req(method, path, body) {
      gh.calls.push(`${method} ${path}`);
      if (failing) throw new Error('GitHub is down');
      let m;
      if (method === 'POST' && /\/issues\/\d+\/comments$/.test(path)) {
        const c = { id: next++, user: { login: BOT }, body: body.body }; gh.comments.push(c); return c;
      }
      if ((m = /\/issues\/comments\/(\d+)$/.exec(path))) {
        const c = gh.comments.find((x) => x.id === Number(m[1]));
        if (c && method === 'GET') return { ...c };
        if (c && method === 'PATCH') { c.body = body.body; return c; }
      }
      if (method === 'POST' && (m = /\/statuses\/(\w+)$/.exec(path))) { gh.statuses.push({ sha: m[1], ...body }); return {}; }
      throw new Error(`req ${method} ${path}`);
    },
  };
  return gh;
}

/** Write the given out/ files (objects are JSON, strings are written as they are) and run the finalizer. */
async function finalize({ files = {}, wake = WAKE, env = {}, gh = fakeGh({ comments: [{ ...PLACEHOLDER }] }) } = {}) {
  const outDir = join(mkdtempSync(join(tmpdir(), 'finalize-')), 'out');
  mkdirSync(outDir, { recursive: true });
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(outDir, name), typeof value === 'string' ? value : JSON.stringify(value));
  }
  const notes = { log: [], annotate: [] };
  const result = await finalizeRun({
    wake, outDir,
    env: { ...ENV, PUSH_OUTCOME: 'skipped', APPLY_OUTCOME: 'success', JOB_STATUS: 'success', ...env },
    gh, log: (m) => notes.log.push(m), annotate: (m) => notes.annotate.push(m), now: NOW,
  });
  const readOut = (name) => JSON.parse(readFileSync(join(outDir, name), 'utf8'));
  return { ...result, gh, outDir, notes, readOut };
}

const startBody = (gh) => gh.comments.find((c) => c.id === 55).body;
const cards = (gh) => gh.comments.filter((c) => /cimmeria-factory:scorecard/.test(c.body));

test('a stop before the first model call is blocked, names the factory reason, and keeps the run link and hop marker', async () => {
  const r = await finalize({ files: { 'stop.json': { reason: 'the run budget was spent before the first call' } } });
  assert.equal(r.outcome, 'blocked');
  assert.equal(r.preserve, false);
  const body = startBody(r.gh);
  assert.match(body, /the run budget was spent before the first call/);
  assert.match(body, /\*\*Next step:\*\*/);
  assert.match(body, /<!-- cimmeria-factory:hop=2 agent=cpp-implementer round=3 -->/);
  assert.match(body, /\[watch the run\]\(https:\/\/github\.com\/o\/r\/actions\/runs\/777\)/);
  assert.equal(r.notes.annotate.length, 1);
  assert.match(r.notes.annotate[0], /^::error::/);
});

test('a completed run leaves the start comment alone and raises no error', async () => {
  const r = await finalize({ files: { 'result.json': GOOD, 'run.json': { agent: 'cpp-implementer', hop: 2 } } });
  assert.equal(r.outcome, 'completed');
  assert.equal(r.preserve, false);
  assert.equal(r.gh.calls.some((c) => c.includes('/issues/comments/55')), false, 'the apply step already wrote the start comment');
  assert.deepEqual(r.notes.annotate, []);
  assert.equal(r.readOut('run.json').outcome, 'completed');
});

test('an agent that reported blocked keeps its own words under the outcome, so nothing it said is lost', async () => {
  const r = await finalize({
    files: { 'result.json': { ...GOOD, status: 'blocked', body_markdown: 'The contract needs a human decision.' } },
    gh: fakeGh({ comments: [{ id: 55, user: { login: BOT }, body: 'The contract needs a human decision.' }] }),
  });
  assert.equal(r.outcome, 'blocked');
  const body = startBody(r.gh);
  assert.match(body, /\*\*Next step:\*\*/);
  assert.match(body, /\n\n---\n\nThe contract needs a human decision\./);
});

test('an invalid result is validation_failed and is not republished', async () => {
  const { title, ...missing } = GOOD;   // the schema requires a title
  const r = await finalize({ files: { 'result.json': missing } });
  assert.equal(r.outcome, 'validation_failed');
  assert.equal(r.preserve, false);
  assert.match(startBody(r.gh), /Do not republish\./);
  assert.match(r.notes.annotate[0], /validation_failed/);
});

test('a publication failure is preserved, names what landed, and carries the expiry date', async () => {
  const r = await finalize({
    files: {
      'result.json': GOOD, 'pushed.json': { sha: 'abc123' }, 'run.json': { agent: 'cpp-implementer', hop: 2, landed: ['comment'] },
      'failure.json': { step: 'apply', exit_code: 1, error_class: 'git', at: NOW.toISOString() },
    },
    env: { APPLY_OUTCOME: 'failure', JOB_STATUS: 'failure' },
  });
  assert.equal(r.outcome, 'publication_failed');
  assert.equal(r.preserve, true);
  const body = startBody(r.gh);
  assert.match(body, /Landed before the failure: branch pushed, comment posted\./);
  assert.match(body, /The saved bundle expires 2027-01-15\./);
  assert.match(body, /node factory\/cli\.mjs republish --run <run-id>/);
});

test('a refused workflows permission is permission_denied, which is preserved for a human to republish', async () => {
  const r = await finalize({
    files: { 'result.json': GOOD, 'failure.json': { step: 'push', exit_code: 1, error_class: 'permission_denied', at: NOW.toISOString() } },
    env: { PUSH_OUTCOME: 'failure', JOB_STATUS: 'failure' },
  });
  assert.equal(r.outcome, 'permission_denied');
  assert.equal(r.preserve, true);
  assert.match(startBody(r.gh), /Nothing reached GitHub\./);
});

test('a run whose result is stale is named stale, with the reason the apply step recorded', async () => {
  const reason = 'pull request #88 moved from aaaaaaaaaaaa to bbbbbbbbbbbb while the agent ran';
  const r = await finalize({ files: { 'result.json': GOOD, 'run.json': { agent: 'cpp-implementer', dropped: reason } } });
  assert.equal(r.outcome, 'stale');
  assert.match(startBody(r.gh), /moved from aaaaaaaaaaaa to bbbbbbbbbbbb/);
});

test('a cancelled job is cancelled, not a publication failure', async () => {
  const r = await finalize({ files: { 'result.json': GOOD }, env: { JOB_STATUS: 'cancelled' } });
  assert.equal(r.outcome, 'cancelled');
  assert.equal(r.preserve, false);
});

test('text the model or a tool wrote is sanitized: no links, tokens, mentions, markup or code spans reach the comment', async () => {
  const hostile = 'see https://evil.example/x ghp_abcdefghijklmnopqrstuvwxyz0123 @mallory <img src=x onerror=1> `cmd`';
  const r = await finalize({ files: { 'stop.json': { reason: hostile } } });
  const body = startBody(r.gh);
  assert.doesNotMatch(body, /evil\.example/);
  assert.doesNotMatch(body, /ghp_/);
  assert.doesNotMatch(body, /@mallory/);
  assert.doesNotMatch(body, /<img/);
  assert.doesNotMatch(body, /`cmd`/);
});

test('when every GitHub write fails, the finalizer still resolves, records each failure, and does not throw', async () => {
  const r = await finalize({ files: { 'stop.json': { reason: 'stopped' } }, gh: fakeGh({ comments: [{ ...PLACEHOLDER }], failing: true }) });
  assert.equal(r.outcome, 'blocked');
  assert.ok(r.writes.includes('run.json'));
  assert.ok(r.writes.some((w) => /^start comment failed: GitHub is down/.test(w)));
  assert.ok(r.writes.some((w) => /^scorecard failed: GitHub is down/.test(w)));
});

test('with no GitHub client the outcome is still decided and written to out/run.json', async () => {
  const r = await finalize({ files: { 'stop.json': { reason: 'stopped' } }, gh: null });
  assert.equal(r.outcome, 'blocked');
  assert.equal(r.readOut('run.json').outcome, 'blocked');
  assert.equal(r.gh, null);
});

test('a run with no start comment gets a new comment on its subject, only when the outcome is not completed', async () => {
  const blocked = await finalize({ files: { 'stop.json': { reason: 'stopped' } }, wake: { ...WAKE, start: undefined }, gh: fakeGh() });
  const posted = blocked.gh.comments.filter((c) => !/cimmeria-factory:scorecard/.test(c.body));
  assert.equal(posted.length, 1);
  assert.match(posted[0].body, /\*\*Next step:\*\*/);

  const done = await finalize({ files: { 'result.json': GOOD }, wake: { ...WAKE, start: undefined }, gh: fakeGh() });
  assert.equal(done.gh.comments.filter((c) => !/cimmeria-factory:scorecard/.test(c.body)).length, 0);
});

test('a quiet shadow audit that ends agent_failed posts no comment, patches none and sets no status; run.json and the ledger still record it', async () => {
  const shadow = { agent: 'code-reviewer', hop: 2, round: 1, quiet: true, data: { audit: true }, subject: { type: 'pr', number: 180, headSha: 'a'.repeat(40) } };
  const gh = fakeGh();
  const r = await finalize({ wake: { ...shadow }, files: {}, gh });
  assert.equal(r.outcome, 'agent_failed');
  assert.equal(gh.comments.filter((c) => !/cimmeria-factory:scorecard/.test(c.body)).length, 0, 'no comment is posted on the PR');
  assert.equal(gh.statuses.length, 0, 'no status is set');
  assert.equal(gh.calls.some((c) => /^PATCH /.test(c)), false, 'no comment is edited');
  assert.equal(r.readOut('run.json').outcome, 'agent_failed', 'run.json records the outcome');
  assert.equal(cards(gh).length, 1, 'the ledger still counts the run');
  const ledger = parseLedger(cards(gh)[0].body);
  assert.equal(ledger.runs.filter((x) => x.run_id === '777').length, 1);
});

test('a verify run that produced no result leaves an error status on its head, not a pending one', async () => {
  const wake = { agent: 'verify', hop: 4, round: 0, subject: { type: 'pr', number: 9, headSha: 'abc123' } };
  const r = await finalize({ wake, gh: fakeGh() });
  assert.equal(r.outcome, 'agent_failed');
  assert.equal(r.gh.statuses.length, 1);
  assert.deepEqual(
    { sha: r.gh.statuses[0].sha, state: r.gh.statuses[0].state, context: r.gh.statuses[0].context, description: r.gh.statuses[0].description },
    { sha: 'abc123', state: 'error', context: STATUS.verify, description: 'No evidence: the verify run produced no result' },
  );
});

test('a verify run that was stopped by the factory does not set a status: the stop already said why', async () => {
  const wake = { agent: 'verify', hop: 4, subject: { type: 'pr', number: 9, headSha: 'abc123' } };
  const r = await finalize({ wake, files: { 'stop.json': { reason: 'stopped' } }, gh: fakeGh() });
  assert.equal(r.outcome, 'blocked');
  assert.equal(r.gh.statuses.length, 0);
});

test('a re-run of the same run id leaves one ledger entry for it, not two', async () => {
  const wake = { agent: 'cpp-implementer', hop: 2, subject: { type: 'issue', number: 88 } };
  const gh = fakeGh();
  await finalize({ wake: { ...wake }, files: { 'stop.json': { reason: 'stopped' } }, gh });
  await finalize({ wake: { ...wake }, files: { 'stop.json': { reason: 'stopped' } }, gh, env: {} });
  const ledger = parseLedger(cards(gh)[0].body);
  assert.equal(cards(gh).length, 1);
  assert.equal(ledger.runs.filter((x) => x.run_id === '777').length, 1);
});

test('an unreadable run.json does not stop the finalizer; the run is then an agent failure', async () => {
  const r = await finalize({ files: { 'run.json': '{ not json' }, gh: null });
  assert.equal(r.outcome, 'agent_failed');
});

test('readState reads the step outcomes and the out/ files as facts', () => {
  const s = readState({ wake: { agent: 'cpp-implementer' }, outDir: '/nonexistent-dir-for-test', env: { APPLY_OUTCOME: 'failure' } });
  assert.equal(s.hasResult, false);
  assert.equal(s.publishFailed, true);
  assert.equal(s.stopped, false);
});

test('landedDetail names what reached GitHub, and says so when nothing did or when it is not known', () => {
  assert.equal(landedDetail({ landed: ['createPr', 'comment'], pushed: { sha: 'x' }, failure: {} }),
    'Landed before the failure: branch pushed, pull request opened, comment posted.');
  assert.equal(landedDetail({ landed: [], pushed: null, failure: { step: 'push' } }), 'Nothing reached GitHub.');
  assert.equal(landedDetail({ landed: undefined, pushed: null, failure: { step: 'apply' } }), 'Which writes landed was not recorded.');
});

test('expiryDate is the run date plus the retention, as a calendar date', () => {
  assert.equal(expiryDate(new Date('2026-12-16T10:00:00Z')), '2027-01-15');
  assert.equal(expiryDate(new Date('2026-01-01T00:00:00Z')), '2026-01-31');
});

test('outcomeBody carries the hop marker with its round, and keeps only a previous body that is not the placeholder', () => {
  const fx = { head: '⛔ **a** `blocked`: stopped.', next: '**Next step:** fix it.' };
  const body = outcomeBody(fx, { agent: 'cpp-implementer', hop: 2, round: 3 }, 'https://x/y', '⏳ **a** started');
  assert.match(body, /<!-- cimmeria-factory:hop=2 agent=cpp-implementer round=3 -->$/);
  assert.doesNotMatch(body, /started/);
  const kept = outcomeBody(fx, { agent: 'a', hop: 0 }, null, 'Earlier words.');
  assert.match(kept, /\n\n---\n\nEarlier words\.$/);
  assert.doesNotMatch(outcomeBody(fx, { agent: 'a', hop: null }, null, null), /cimmeria-factory:hop/);
});

test('telemetryFor uses run.json as written, or the minimum from the wake when run.json is missing', () => {
  const t = telemetryFor({ wake: { agent: 'triage', hop: 1, subject: { type: 'issue', number: 5, headSha: null } }, run: null, outcome: 'agent_failed', env: { GITHUB_RUN_ID: '9', GITHUB_RUN_ATTEMPT: '2' }, now: NOW });
  assert.equal(t.run_id, '9');
  assert.equal(t.run_attempt, 2);
  assert.equal(t.outcome, 'agent_failed');
  assert.equal(t.model_calls, 0);
  assert.equal(t.cost_usd, 0);
  const kept = telemetryFor({ wake: {}, run: { agent: 'x', model_calls: 4 }, outcome: 'stale', env: {}, now: NOW });
  assert.equal(kept.model_calls, 4);
  assert.equal(kept.outcome, 'stale');
});
