// Factory issue templates (IT-16, design § 4.1-4.4): tests for the parent rollup runner. A stub `gh` keeps a small world of
// issues, comments and events and records every call; nothing reaches the network. Logins, repo and ids are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guardGh, runRollup, summarySay } from '../../cimmeria/rollup-run.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'cimmeria-factory[bot]';
const REPO = 'fixture/cimmeria';
const REPO_URL = `https://api.github.com/repos/${REPO}`;
const T0 = '2026-01-01T00:00:00Z';
const T1 = '2026-01-02T00:00:00Z';
const T2 = '2026-01-03T00:00:00Z';
const ENV = { FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: BOT, FACTORY_ROLLUP: '1' };

const CAMPAIGN_BODY = '### Campaign slug\n\nfixture-campaign\n\n### Waves\n\n- [ ] #2 Wave two\n';
const WAVE_BODY = '### Wave number\n\n2\n\n### Part of\n\n#1\n\n### Packets\n\n- [ ] #11 Packet eleven\n- [ ] #12 Packet twelve\n';
const WAVE3_BODY = '### Wave number\n\n3\n\n### Part of\n\n#1\n\n### Packets\n\n';
const PACKET_BODY = '### Part of\n\n#2\n\n### Steps\n\n1. Do the work.\n';

const issueEvent = (number) => ({ name: 'issues', payload: { issue: { number } } });
const url = (id) => `https://github.com/${REPO}/issues/2#issuecomment-${id}`;
const verdictComment = (id, login, text, at) => ({ id, user: { login }, body: text, created_at: at, html_url: url(id) });

/** A world with campaign 1, wave 2 (packets 11 and 12) and wave 3 (no packets). Every packet is open until a test sets it. */
function makeWorld() {
  const issue = (number, body, state = 'open', reason = null) => ({ number, state, state_reason: reason, title: `Issue ${number}`, body, repository_url: REPO_URL, user: { login: 'alice' } });
  return {
    nextId: 900,
    issues: new Map([
      [1, issue(1, CAMPAIGN_BODY)],
      [2, issue(2, WAVE_BODY)],
      [3, issue(3, WAVE3_BODY)],
      [11, issue(11, PACKET_BODY)],
      [12, issue(12, PACKET_BODY)],
    ]),
    subs: new Map([[1, [2]], [2, [11, 12]], [3, []]]),
    comments: new Map(),
    events: new Map(),
    parents: new Map(),
    roles: new Map([['alice', 'maintain'], ['bob', 'write'], ['carol', 'read']]),
  };
}

function setState(w, number, state, reason = null) {
  Object.assign(w.issues.get(number), { state, state_reason: reason });
}

/** A stub `gh` over the world. `failPaged` lists path suffixes whose paged read throws; `failPermission` is a login whose permission read gives 502. */
function stubGh(w, { failPaged = [], failPermission = null } = {}) {
  const issueOf = (number) => {
    const found = w.issues.get(Number(number));
    if (!found) throw new Error(`GET /issues/${number} -> 404: Not Found`);
    return found;
  };
  const gh = {
    repo: REPO,
    calls: [],
    async req(method, path, body) {
      gh.calls.push([method, path, body]);
      const p = path.replace('/repos/{repo}', '');
      let m;
      if (method === 'GET' && (m = /^\/issues\/(\d+)$/.exec(p))) return structuredClone(issueOf(m[1]));
      if (method === 'GET' && (m = /^\/issues\/(\d+)\/parent$/.exec(p))) {
        if (!w.parents.has(Number(m[1]))) throw new Error(`GET ${path} -> 404: Not Found`);
        return { number: w.parents.get(Number(m[1])) };
      }
      if (method === 'GET' && (m = /^\/collaborators\/([^/]+)\/permission$/.exec(p))) {
        if (m[1] === failPermission) throw new Error(`GET ${path} -> 502: Bad Gateway`);
        return { role_name: w.roles.get(m[1]) ?? 'none' };
      }
      if (method === 'PATCH' && (m = /^\/issues\/comments\/(\d+)$/.exec(p))) {
        const found = [...w.comments.values()].flat().find((comment) => comment.id === Number(m[1]));
        found.body = body.body;
        return {};
      }
      if (method === 'POST' && (m = /^\/issues\/(\d+)\/comments$/.exec(p))) {
        const list = w.comments.get(Number(m[1])) ?? [];
        w.nextId += 1;
        list.push({ id: w.nextId, user: { login: BOT }, body: body.body, created_at: T2, html_url: url(w.nextId) });
        w.comments.set(Number(m[1]), list);
        return {};
      }
      if (method === 'PATCH' && (m = /^\/issues\/(\d+)$/.exec(p))) {
        const issue = issueOf(m[1]);
        Object.assign(issue, body);
        // As GitHub does: a close records its closer, a reopen clears it.
        if (body.state === 'closed') issue.closed_by = { login: BOT };
        if (body.state === 'open') issue.closed_by = null;
        return {};
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
    async paged(path) {
      gh.calls.push(['PAGED', path]);
      const p = path.replace('/repos/{repo}', '');
      if (failPaged.some((suffix) => p.endsWith(suffix))) throw new Error(`GET ${path} -> 500: Server Error`);
      let m;
      if ((m = /^\/issues\/(\d+)\/sub_issues$/.exec(p))) return (w.subs.get(Number(m[1])) ?? []).map((n) => structuredClone(issueOf(n)));
      if ((m = /^\/issues\/(\d+)\/comments$/.exec(p))) return structuredClone(w.comments.get(Number(m[1])) ?? []);
      if ((m = /^\/issues\/(\d+)\/events$/.exec(p))) return structuredClone(w.events.get(Number(m[1])) ?? []);
      throw new Error(`unexpected paged ${path}`);
    },
  };
  return withLive(gh);
}

async function run(w, { env = {}, event = issueEvent(12), failPaged, failPermission } = {}) {
  const gh = stubGh(w, { failPaged, failPermission });
  const lines = [];
  const result = await runRollup({ env: { ...ENV, ...env }, event, gh, say: (line) => lines.push(line) });
  const sent = gh.calls.filter(([method]) => ['POST', 'PATCH'].includes(method));
  return { result, gh, lines, sent };
}

const approvedShip = (w, at = T1) => w.comments.set(2, [verdictComment(501, 'alice', 'wave-review: ship docs/analysis/x/review.md', at)]);

test('a failed sub-issue read writes nothing and exits 0', async () => {
  const w = makeWorld();
  const { result, sent, lines } = await run(w, { failPaged: ['/sub_issues'] });
  assert.deepEqual(result.writes, []);
  assert.equal(result.exit, 0);
  assert.equal(result.action, 'fail-closed');
  assert.deepEqual(sent, []);
  assert.ok(lines.some((line) => line.includes('fail closed')));
});

test('the last packet closes the wave completed with an approver ship, and the comment links the verdict', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const { result, sent } = await run(w);
  assert.equal(result.action, 'closed');
  assert.equal(result.exit, 0);
  const [tick, post, close] = sent;
  assert.equal(tick[1], '/repos/{repo}/issues/2');
  assert.ok(tick[2].body.includes('- [x] #11 Packet eleven'));
  assert.ok(tick[2].body.includes('- [x] #12 Packet twelve'));
  assert.equal(post[1], '/repos/{repo}/issues/2/comments');
  assert.ok(post[2].body.includes('closed-by=factory'));
  assert.ok(post[2].body.includes(`Closed by the factory: all 2 packets are done and the wave review returned ship (${url(501)}).`));
  assert.deepEqual(close, ['PATCH', '/repos/{repo}/issues/2', { state: 'closed', state_reason: 'completed' }]);
  assert.equal(w.issues.get(2).state, 'closed');
});

test('a replay after a full sync writes nothing', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  await run(w);
  const second = await run(w);
  assert.deepEqual(second.sent, []);
  assert.equal(second.result.action, 'unchanged');
  assert.deepEqual(second.result.writes, []);
});

test('paused before the run, with the snapshot 0: action off and no write', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const gh = stubGh(w);
  gh.vars.FACTORY_PAUSED = '1';
  const result = await runRollup({ env: { ...ENV }, event: issueEvent(12), gh, say: () => {} });
  assert.equal(result.action, 'off');
  assert.deepEqual(result.writes, []);
  assert.deepEqual(gh.calls.filter(([method]) => ['POST', 'PATCH'].includes(method)), []);
});

test('a pause set after the first write: exactly one write is recorded and the run is off', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const gh = stubGh(w);
  const inner = gh.req;
  gh.req = async (method, path, body) => {
    const reply = await inner(method, path, body);
    if (method !== 'GET') gh.vars.FACTORY_PAUSED = '1';
    return reply;
  };
  const lines = [];
  const result = await runRollup({ env: { ...ENV }, event: issueEvent(12), gh, say: (line) => lines.push(line) });
  assert.equal(result.action, 'off');
  assert.equal(result.writes.length, 1);
  assert.equal(result.writes[0].method, 'PATCH');
  assert.ok(lines.some((line) => line.includes('paused, stopped before')));
});

test('a dry run lists its writes and reads no pause variable', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const gh = stubGh(w);
  gh.vars.FACTORY_PAUSED = '1';
  const seen = [];
  const inner = gh.req;
  gh.req = (method, path, body) => {
    seen.push(path);
    return inner(method, path, body);
  };
  const lines = [];
  const result = await runRollup({ env: { ...ENV, FACTORY_ROLLUP: undefined }, event: issueEvent(12), gh, say: (line) => lines.push(line) });
  assert.notEqual(result.action, 'off');
  assert.ok(result.writes.length > 0);
  assert.ok(lines.some((line) => line.startsWith('dry run:')));
  assert.deepEqual(w.issues.get(2).state, 'open');
  assert.deepEqual(seen.filter((path) => path.includes('/actions/variables/')), []);
});

test('without FACTORY_ROLLUP=1 nothing is written and each planned write is logged as a dry run', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const { result, sent, lines } = await run(w, { env: { FACTORY_ROLLUP: undefined } });
  assert.equal(result.action, 'closed');
  assert.equal(result.exit, 0);
  assert.deepEqual(sent, []);
  assert.equal(w.issues.get(2).state, 'open');
  assert.equal(result.writes.length, 3);
  assert.equal(lines.length, 4);
  assert.equal(lines[0], 'rollup: #2 wave, open; children: #11 done, #12 done; verdict: ship; complete: yes');
  assert.ok(lines.slice(1).every((line) => line.startsWith('dry run: ')));
});

test('a child reopened under a wave the factory closed reopens the wave and cascades to its campaign', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  setState(w, 2, 'closed', 'completed');
  setState(w, 1, 'closed', 'completed');
  w.issues.get(2).closed_by = { login: BOT };
  w.issues.get(1).closed_by = { login: BOT };
  w.comments.set(2, [{ id: 601, user: { login: BOT }, body: '<!-- cimmeria-factory:rollup v=1 parent=2 closed-by=factory -->\n2 of 2 packets done.', created_at: T1, html_url: url(601) }]);
  w.comments.set(1, [{ id: 602, user: { login: BOT }, body: '<!-- cimmeria-factory:rollup v=1 parent=1 closed-by=factory -->\n1 of 1 waves done.', created_at: T1, html_url: url(602) }]);
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { result, sent, lines } = await run(w, { event: issueEvent(12) });
  assert.ok(lines.includes('rollup: #1 campaign, closed; children: #2 open; complete: no'));
  assert.equal(result.action, 'reopened');
  assert.ok(sent.some(([m, p, b]) => m === 'PATCH' && p === '/repos/{repo}/issues/2' && b.state === 'open'));
  assert.ok(sent.some(([m, p, b]) => m === 'PATCH' && p === '/repos/{repo}/issues/1' && b.state === 'open'));
  assert.equal(w.issues.get(1).state, 'open');
  assert.ok(!w.comments.get(2)[0].body.includes('closed-by=factory'));
  assert.ok(sent.some(([m, p]) => m === 'POST' && p === '/repos/{repo}/issues/2/comments'));
});

test('a wave a human closed only gets a comment', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  setState(w, 2, 'closed', 'completed');
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { result, sent } = await run(w);
  assert.equal(result.action, 'commented');
  assert.deepEqual(sent.map(([m, p]) => `${m} ${p}`), ['POST /repos/{repo}/issues/2/comments']);
  assert.equal(w.issues.get(2).state, 'closed');
});

test('a not_planned child stops the close and the comment names it', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'not_planned');
  approvedShip(w);
  const { result, sent } = await run(w);
  assert.equal(result.action, 'updated');
  assert.ok(!sent.some(([m, , b]) => m === 'PATCH' && b?.state === 'closed'));
  assert.ok(sent.some(([, , b]) => b?.body?.includes('Blocked: #12 was closed as not planned.')));
});

test('a native parent missing falls back to Part of', async () => {
  const w = makeWorld();
  const { gh, result } = await run(w, { event: issueEvent(12) });
  assert.equal(result.action, 'updated');
  assert.ok(gh.calls.some(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/2/sub_issues'));
});

test('a native parent that differs from Part of wins, and the mismatch is logged', async () => {
  const w = makeWorld();
  w.parents.set(12, 3);
  const { gh, lines } = await run(w, { event: issueEvent(12) });
  assert.ok(gh.calls.some(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/3/sub_issues'));
  assert.ok(!gh.calls.some(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/2/sub_issues'));
  assert.ok(lines.some((line) => line.includes('native link wins')));
});

test('a paused snapshot of 1 gives action off with no reads', async () => {
  const w = makeWorld();
  const { result, gh } = await run(w, { env: { FACTORY_PAUSED_SNAPSHOT: '1' } });
  assert.equal(result.action, 'off');
  assert.equal(gh.calls.length, 0);
});

test('the allowlist refuses DELETE and other routes', async () => {
  const gh = stubGh(makeWorld());
  const api = guardGh(gh);
  await assert.rejects(api.req('DELETE', '/repos/{repo}/issues/2'), /route refused/);
  await assert.rejects(api.paged('/repos/{repo}/labels'), /route refused/);
  await assert.rejects(api.req('PATCH', '/repos/{repo}/labels/x'), /route refused/);
  assert.equal(gh.calls.length, 0);
});

test('all children done, an approver ship, and a reopen after the verdict: no close, the verdict is pending', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { result, sent } = await run(w);
  assert.ok(!sent.some(([m, , b]) => m === 'PATCH' && b?.state === 'closed'));
  assert.ok(sent.some(([, , b]) => b?.body?.includes('review verdict: pending')));
  assert.equal(result.action, 'updated');
});

test('a reopen before the verdict does not void it, so the wave closes', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  w.events.set(12, [{ event: 'reopened', created_at: T0 }]);
  const { result } = await run(w);
  assert.equal(result.action, 'closed');
  assert.equal(w.issues.get(2).state, 'closed');
});

test('a child events read that throws writes nothing, exits 0 and logs the error', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  approvedShip(w);
  const { result, sent, lines } = await run(w, { failPaged: ['/events'] });
  assert.deepEqual(sent, []);
  assert.deepEqual(result.writes, []);
  assert.equal(result.exit, 0);
  assert.ok(lines.some((line) => line.includes('fail closed')));
});

test('the closing comment links the html_url of the verdict that won', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  w.comments.set(2, [
    verdictComment(501, 'alice', 'wave-review: ship docs/analysis/x/review.md', T1),
    verdictComment(502, 'bob', 'wave-review: ship docs/analysis/x/review.md', T2),
  ]);
  const { sent } = await run(w);
  const post = sent.find(([m, p]) => m === 'POST' && p === '/repos/{repo}/issues/2/comments');
  assert.ok(post[2].body.includes(url(502)));
  assert.ok(!post[2].body.includes(url(501)));
});

test('a fix verdict reads no events route', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  w.comments.set(2, [verdictComment(501, 'alice', 'wave-review: fix docs/analysis/x/review.md', T1)]);
  const { result, gh } = await run(w);
  assert.ok(!gh.calls.some(([m, p]) => m === 'PAGED' && p.endsWith('/events')));
  assert.notEqual(result.action, 'closed');
});

test('a child from another repo has its events unread and voids the ship', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  w.issues.get(12).repository_url = 'https://api.github.com/repos/fixture/other/issues/12';
  approvedShip(w);
  const { result, gh, lines } = await run(w);
  assert.ok(!gh.calls.some(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/12/events'));
  assert.ok(gh.calls.some(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/11/events'));
  assert.notEqual(result.action, 'closed');
  assert.ok(lines.some((line) => line.includes('another repo')));
  assert.ok(lines.includes('rollup: #2 wave, open; children: #11 done, #12 done (other repo); verdict: pending; complete: no'));
});

test('a failed permission read on a later wave-review fails closed and writes nothing', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  w.comments.set(2, [
    verdictComment(501, 'alice', 'wave-review: ship docs/analysis/x/review.md', T1),
    verdictComment(502, 'bob', 'wave-review: fix docs/analysis/x/review.md', T2),
  ]);
  const { result, sent } = await run(w, { failPermission: 'bob' });
  assert.equal(result.action, 'fail-closed');
  assert.equal(result.exit, 0);
  assert.deepEqual(sent, []);
  assert.deepEqual(result.writes, []);
  assert.equal(w.issues.get(2).state, 'open');
});

test('a wave a human closed after the factory closed it is not reopened, and its marker is dropped', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  setState(w, 2, 'closed', 'completed');
  w.issues.get(2).closed_by = { login: 'alice' };
  w.comments.set(2, [{ id: 601, user: { login: BOT }, body: '<!-- cimmeria-factory:rollup v=1 parent=2 closed-by=factory -->\n2 of 2 packets done.', created_at: T1, html_url: url(601) }]);
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { result, sent } = await run(w, { event: issueEvent(12) });
  assert.ok(!sent.some(([, , b]) => b?.state !== undefined));
  assert.equal(w.issues.get(2).state, 'closed');
  assert.ok(!w.comments.get(2)[0].body.includes('closed-by=factory'));
  assert.equal(result.action, 'commented');
});

test('a Part of URL of another repo is not a parent', async () => {
  const w = makeWorld();
  w.issues.get(12).body = '### Part of\n\nhttps://github.com/fixture/other/issues/2\n';
  const { result, sent, lines } = await run(w, { event: issueEvent(12) });
  assert.equal(result.action, 'no-parent');
  assert.deepEqual(sent, []);
  assert.deepEqual(result.writes, []);
  assert.ok(lines.some((line) => line.includes('has no parent')));
});

test('a closed sub-issue of another repo does not tick the task line of the same number', async () => {
  const w = makeWorld();
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'closed', 'completed');
  w.issues.get(12).repository_url = 'https://api.github.com/repos/fixture/other/issues/12';
  const { sent } = await run(w);
  const tick = sent.find(([m, p, b]) => m === 'PATCH' && p === '/repos/{repo}/issues/2' && b?.body !== undefined);
  assert.ok(tick[2].body.includes('- [x] #11 Packet eleven'));
  assert.ok(tick[2].body.includes('- [ ] #12 Packet twelve'));
});

test('a wave with more than 100 children is never closed', async () => {
  const w = makeWorld();
  const kids = Array.from({ length: 101 }, (_, i) => 1000 + i);
  for (const n of kids) {
    w.issues.set(n, { number: n, state: 'closed', state_reason: 'completed', title: `Issue ${n}`, body: '', repository_url: REPO_URL, user: { login: 'alice' } });
  }
  w.subs.set(2, kids);
  approvedShip(w);
  const { result, sent, lines } = await run(w);
  assert.equal(result.action, 'updated');
  assert.ok(!sent.some(([m, , b]) => m === 'PATCH' && b?.state === 'closed'));
  assert.ok(lines.some((line) => line.includes('more than 100 children')));
});

test('a Part of cycle between two waves stops at the wave already visited', async () => {
  const w = makeWorld();
  w.issues.get(2).body = '### Wave number\n\n2\n\n### Part of\n\n#3\n\n### Packets\n\n- [ ] #11 Packet eleven\n- [ ] #12 Packet twelve\n';
  w.issues.get(3).body = '### Wave number\n\n3\n\n### Part of\n\n#2\n\n### Packets\n\n';
  w.subs.set(3, [2]);
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  setState(w, 2, 'closed', 'completed');
  setState(w, 3, 'closed', 'completed');
  for (const n of [2, 3]) {
    w.issues.get(n).closed_by = { login: BOT };
    w.comments.set(n, [{ id: 700 + n, user: { login: BOT }, body: `<!-- cimmeria-factory:rollup v=1 parent=${n} closed-by=factory -->\n${n} done.`, created_at: T1, html_url: url(700 + n) }]);
  }
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { result, gh, sent } = await run(w, { event: issueEvent(12) });
  assert.equal(result.action, 'reopened');
  const opened = sent.filter(([m, , b]) => m === 'PATCH' && b?.state === 'open').map(([, p]) => p).sort();
  assert.deepEqual(opened, ['/repos/{repo}/issues/2', '/repos/{repo}/issues/3']);
  assert.ok(!sent.some(([, p]) => p === '/repos/{repo}/issues/1'));
  assert.equal(gh.calls.filter(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/2/sub_issues').length, 1);
});

test('the cascade stops after the parent of the reopened wave', async () => {
  const w = makeWorld();
  const wave = (n, up) => `### Wave number\n\n${n}\n\n### Part of\n\n#${up}\n\n### Packets\n\n`;
  w.issues.get(2).body = `${wave(2, 3)}- [ ] #11 Packet eleven\n- [ ] #12 Packet twelve\n`;
  w.issues.get(3).body = wave(3, 4);
  w.issues.set(4, { ...structuredClone(w.issues.get(3)), number: 4, body: wave(4, 1) });
  w.subs.set(3, [2]);
  w.subs.set(4, [3]);
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  for (const n of [2, 3, 4]) {
    setState(w, n, 'closed', 'completed');
    w.issues.get(n).closed_by = { login: BOT };
    w.comments.set(n, [{ id: 700 + n, user: { login: BOT }, body: `<!-- cimmeria-factory:rollup v=1 parent=${n} closed-by=factory -->\n${n} done.`, created_at: T1, html_url: url(700 + n) }]);
  }
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { sent, lines } = await run(w, { event: issueEvent(12) });
  const opened = sent.filter(([m, , b]) => m === 'PATCH' && b?.state === 'open').map(([, p]) => p).sort();
  assert.deepEqual(opened, ['/repos/{repo}/issues/2', '/repos/{repo}/issues/3']);
  assert.equal(w.issues.get(4).state, 'closed');
  assert.ok(lines.some((line) => line.includes('cascade') && line.includes('stopped')));
});

test('a wave whose Part of names itself is rolled up once', async () => {
  const w = makeWorld();
  w.issues.get(2).body = '### Wave number\n\n2\n\n### Part of\n\n#2\n\n### Packets\n\n- [ ] #11 Packet eleven\n- [ ] #12 Packet twelve\n';
  setState(w, 11, 'closed', 'completed');
  setState(w, 12, 'open');
  setState(w, 2, 'closed', 'completed');
  w.issues.get(2).closed_by = { login: BOT };
  w.comments.set(2, [{ id: 702, user: { login: BOT }, body: '<!-- cimmeria-factory:rollup v=1 parent=2 closed-by=factory -->\n2 done.', created_at: T1, html_url: url(702) }]);
  w.events.set(12, [{ event: 'reopened', created_at: T2 }]);
  const { gh } = await run(w, { event: issueEvent(12) });
  assert.equal(gh.calls.filter(([m, p]) => m === 'PAGED' && p === '/repos/{repo}/issues/2/sub_issues').length, 1);
});

test('a policy pause gives action off with no reads, although the snapshot is 0', async () => {
  const { result, gh } = await run(makeWorld(), { env: { FACTORY_PAUSED: '1' } });
  assert.equal(result.action, 'off');
  assert.equal(gh.calls.length, 0);
});

test('a childless wave is written only when it already has a progress comment', async () => {
  const w = makeWorld();
  w.issues.get(12).body = '### Part of\n\n#3\n';
  const first = await run(w);
  assert.deepEqual(first.sent, []);
  assert.equal(first.result.action, 'unchanged');
  assert.ok(first.lines.includes('rollup: #3 wave, open; children: none; verdict: pending; complete: no'));
  w.comments.set(3, [{ id: 603, user: { login: BOT }, body: '<!-- cimmeria-factory:rollup v=1 parent=3 -->\nold', created_at: T1, html_url: url(603) }]);
  const second = await run(w);
  assert.deepEqual(second.sent.map(([m, p]) => `${m} ${p}`), ['PATCH /repos/{repo}/issues/comments/603']);
});

test('a bot comment that only quotes the marker is not the progress comment', async () => {
  const w = makeWorld();
  setState(w, 2, 'closed', 'completed');
  w.issues.get(2).closed_by = { login: BOT };
  w.comments.set(2, [{ id: 601, user: { login: BOT }, body: 'Quoted: <!-- cimmeria-factory:rollup v=1 parent=2 closed-by=factory -->', created_at: T1, html_url: url(601) }]);
  const { sent } = await run(w);
  assert.deepEqual(sent.map(([m, p]) => `${m} ${p}`), ['POST /repos/{repo}/issues/2/comments']);
  assert.equal(w.issues.get(2).state, 'closed');
});

test('a run with nothing to change still prints the plan line', async () => {
  const w = makeWorld();
  const event = { name: 'workflow_dispatch', payload: {} };
  await run(w, { event, env: { ROLLUP_ISSUE: '2' } });
  const { lines } = await run(w, { event, env: { ROLLUP_ISSUE: '2', FACTORY_ROLLUP: undefined } });
  assert.deepEqual(lines, ['rollup: #2 wave, open; children: #11 open, #12 open; verdict: pending; complete: no']);
});

test('summarySay logs each line and appends it to the step summary when there is one', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rollup-summary-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'summary.md');
  const logged = [];
  const say = summarySay({ GITHUB_STEP_SUMMARY: file }, (line) => logged.push(line));
  say('one');
  say('two');
  summarySay({}, (line) => logged.push(line))('three');
  assert.deepEqual(logged, ['one', 'two', 'three']);
  assert.equal(readFileSync(file, 'utf8'), '- one\n- two\n');
});
