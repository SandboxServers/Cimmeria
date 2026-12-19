import test from 'node:test';
import assert from 'node:assert/strict';
import { recordRun, finalizeCard, finalizeOnClose, collect, isFactoryCommit, fetchFacts } from '../lib/scorecard-gh.mjs';
import { parseLedger, runEntry, addRun, render, MAX_BODY, mergeLedgers } from '../lib/scorecard.mjs';

const BOT = 'cimmeria-factory[bot]';
process.env.FACTORY_BOT_LOGIN = BOT;

/** A tiny in-memory GitHub: issue comments plus the few reads scorecards make. */
function fakeGh({ comments = [], pr = {}, commits = [], reviews = [], issues = [] } = {}) {
  let next = 100;
  const gh = {
    comments, calls: [],
    async paged(path) {
      if (/\/comments$/.test(path)) return gh.comments.map((c) => ({ ...c }));
      if (/\/commits$/.test(path)) return commits;
      if (/\/reviews$/.test(path)) return reviews;
      if (/\/events$/.test(path)) return [];
      throw new Error(`paged ${path}`);
    },
    async req(method, path, body) {
      gh.calls.push(`${method} ${path}`);
      let m;
      if (method === 'POST' && /\/issues\/\d+\/comments$/.test(path)) { const c = { id: next++, user: { login: BOT }, body: body.body }; gh.comments.push(c); return c; }
      if ((m = /\/issues\/comments\/(\d+)$/.exec(path))) {
        const c = gh.comments.find((x) => x.id === Number(m[1]));
        if (method === 'PATCH') { c.body = body.body; return c; }
        if (method === 'DELETE') { gh.comments = gh.comments.filter((x) => x !== c); return {}; }
      }
      if (/\/pulls\/\d+$/.test(path)) return { created_at: '2026-12-14T00:00:00Z', merged_at: '2026-12-14T05:00:00Z', changed_files: 2, additions: 3, deletions: 1, ...pr };
      if (/\/issues\?/.test(path)) return issues;
      if (/\/issues\/\d+$/.test(path)) return { created_at: '2026-12-14T00:00:00Z', closed_at: null };
      throw new Error(`req ${method} ${path}`);
    },
  };
  return gh;
}
const tel = (run_id, agent = 'code-reviewer', extra = {}) => ({ agent, model: 'sonnet', effort: 'high', hop: 1, run_id, outcome: 'result', started_at: `2026-12-14T0${run_id}:00:00Z`, wall_ms: 1000, model_calls: 1, cost_usd: 0.1, usage: {}, ...extra });
const subject = { type: 'pr', number: 9 };

test('recordRun creates one quiet card, then updates it; a re-delivered run counts once', async () => {
  const gh = fakeGh();
  await recordRun(gh, subject, tel(1));
  await recordRun(gh, subject, tel(2, 'test-engineer'));
  await recordRun(gh, subject, tel(2, 'test-engineer'));
  assert.equal(gh.comments.length, 1);
  assert.equal(parseLedger(gh.comments[0].body).runs.length, 2);
  assert.ok(!/^## Scorecard/m.test(gh.comments[0].body), 'nothing to read while the work is open');
});

test('recordRun ignores a scorecard comment from anyone but the bot', async () => {
  const forged = { id: 1, user: { login: 'mallory' }, body: '<!-- cimmeria-factory:scorecard {"v":1,"runs":[{"key":"x"}]} -->' };
  const gh = fakeGh({ comments: [forged] });
  await recordRun(gh, subject, tel(1));
  assert.equal(gh.comments.length, 2);
  assert.equal(parseLedger(gh.comments[1].body).runs.length, 1);
});

test('two jobs that both found no card leave one card holding both runs', async () => {
  const gh = fakeGh();
  // Each job read "no card" before the other posted: simulate by posting the second card directly.
  await recordRun(gh, subject, tel(1));
  gh.comments.push({ id: 50, user: { login: BOT }, body: `<!-- cimmeria-factory:scorecard ${JSON.stringify({ v: 1, runs: [runEntry(tel(2, 'originality-reviewer'))] })} -->` });
  await recordRun(gh, subject, tel(3, 'test-engineer'));
  assert.equal(gh.comments.length, 1);
  assert.deepEqual(parseLedger(gh.comments[0].body).runs.map((r) => r.agent).sort(), ['code-reviewer', 'originality-reviewer', 'test-engineer']);
});

test('a write lost to a racing job is retried', async () => {
  const gh = fakeGh();
  await recordRun(gh, subject, tel(1));
  const patch = gh.req.bind(gh);
  let dropped = false;
  gh.req = async (method, path, body) => {
    if (method === 'PATCH' && !dropped) { dropped = true; return {}; }   // the first write never lands
    return patch(method, path, body);
  };
  await recordRun(gh, subject, tel(2, 'test-engineer'));
  assert.equal(parseLedger(gh.comments[0].body).runs.length, 2);
});

test('closing publishes the roll-up; a run recorded after close keeps it readable', async () => {
  const gh = fakeGh({ commits: [{ author: null, commit: { author: { name: 'cimmeria-factory', email: 'cimmeria-factory@users.noreply.github.com' } } }, { author: { login: 'fixture-maintainer' }, commit: { author: { name: 'Steve' } } }] });
  await recordRun(gh, subject, tel(1));
  assert.equal(await finalizeOnClose(gh, 'pull_request', { action: 'closed', pull_request: { number: 9 } }), true);
  assert.match(gh.comments[0].body, /^## Scorecard/m);
  assert.match(gh.comments[0].body, /Commits \(human\) \| 2 \(1\)/, 'a null-author factory commit is not human');
  await recordRun(gh, subject, tel(2, 'test-engineer'));
  assert.match(gh.comments[0].body, /^## Scorecard/m);
  assert.equal(parseLedger(gh.comments[0].body).runs.length, 2);
  assert.equal(await finalizeOnClose(gh, 'pull_request', { action: 'opened', pull_request: { number: 9 } }), false);
});

test('a thread with no runs gets no scorecard', async () => {
  const gh = fakeGh();
  assert.equal(await finalizeCard(gh, subject), null);
  assert.equal(gh.comments.length, 0);
});

test('factory commits are recognised by login, bot suffix, name or email', () => {
  assert.ok(isFactoryCommit({ author: { login: BOT } }, BOT));
  assert.ok(isFactoryCommit({ author: { login: 'other[bot]' } }, BOT));
  assert.ok(isFactoryCommit({ author: null, commit: { author: { name: 'cimmeria-factory' } } }, BOT));
  assert.ok(isFactoryCommit({ author: null, commit: { author: { name: 'x', email: 'cimmeria-factory@users.noreply.github.com' } } }, BOT));
  assert.ok(!isFactoryCommit({ author: { login: 'fixture-maintainer' }, commit: { author: { name: 'Steve', email: 's@x' } } }, BOT));
});

test('an oversized ledger is trimmed to fit in a comment, and a hostile string cannot break the marker', async () => {
  const runs = Array.from({ length: 100 }, (_, i) => runEntry({ ...tel(1), run_id: i, event: 'x'.repeat(900) + '} --> <b>' }));
  const gh = fakeGh();
  gh.comments.push({ id: 1, user: { login: BOT }, body: '<!-- cimmeria-factory:scorecard {"v":1,"runs":[]} -->' });
  const body = render({ ledger: { v: 1, runs }, facts: {}, subject });
  assert.equal(parseLedger(body).runs.length, 100, 'the marker round-trips despite "} -->" in a field');
  await recordRun(gh, subject, tel(1));
  await finalizeCard(gh, subject);
  assert.ok(gh.comments[0].body.length < MAX_BODY);
});

test('a re-run of the same job is a new run; local runs do not collide', () => {
  const a = runEntry({ ...tel(7), run_attempt: 1 });
  const b = runEntry({ ...tel(7), run_attempt: 2 });
  assert.notEqual(a.key, b.key);
  let l = addRun({ v: 1, runs: [] }, runEntry({ ...tel(null), run_id: null, started_at: 'a' }));
  l = addRun(l, runEntry({ ...tel(null), run_id: null, started_at: 'b' }));
  assert.equal(l.runs.length, 2);
  assert.equal(mergeLedgers(l, l).runs.length, 2);
});

test('collect pages past 100 and rejects a bad limit', async () => {
  const page = (n) => Array.from({ length: 100 }, (_, i) => ({ number: n * 100 + i }));
  const gh = fakeGh();
  const seen = [];
  gh.req = async (method, path) => { seen.push(path); const p = Number(/&page=(\d+)/.exec(path)?.[1] ?? 1); return p <= 2 ? page(p) : []; };
  gh.paged = async () => [];
  assert.deepEqual(await collect(gh, { limit: 250 }), []);
  assert.ok(seen.some((p) => /&page=2/.test(p)));
  await assert.rejects(() => collect(gh, { limit: NaN }), /positive whole number/);
});

test('finalizeCard re-publishes when a writer lands after its PATCH, so the card keeps every run (#105)', async () => {
  const gh = fakeGh();
  await recordRun(gh, subject, tel(1));
  const before = gh.comments[0].body;
  const real = gh.req.bind(gh);
  let raced = false;
  gh.req = async (method, path, body) => {
    const out = await real(method, path, body);
    if (method === 'PATCH' && !raced && /\/issues\/comments\/\d+$/.test(path)) {
      // A recordRun that read the card before our PATCH lands its write after it, carrying run 2 in its ledger.
      raced = true;
      const late = runEntry({ ...tel(2), run_id: 2 });
      gh.comments[0].body = render({ ledger: addRun(parseLedger(before), late), facts: {}, subject });
    }
    return out;
  };
  const published = await finalizeCard(gh, subject);
  assert.equal(gh.comments[0].body, published, 'the card on GitHub is the last roll-up finalize published');
  const keys = parseLedger(gh.comments[0].body).runs.map((r) => r.key);
  assert.equal(keys.length, 2, 'both runs are in the final roll-up ledger');
  assert.ok(keys.some((k) => k.startsWith('2:')), 'the run recorded during the finalize window survives');
});
