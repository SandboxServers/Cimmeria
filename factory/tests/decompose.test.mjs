// Decomposition execution (#92) against an in-memory fake GitHub client. No network: the fake answers the same
// REST paths decompose.mjs uses, records every write, and can be told to fail a call.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decompose, blockersOf, inheritedLabels, pinnedPlan } from '../lib/decompose.mjs';
import { renderPackageTable, workPackagesMarker, packageMarker } from '../lib/packages.mjs';
import { sha256 } from '../lib/contract.mjs';
import { factoryBotLogin } from '../lib/config.mjs';

const BOT = { login: factoryBotLogin(), type: 'Bot' };
const HUMAN = { login: 'fixture-maintainer', type: 'User' };

const EXECUTION = { complexity: 'large', estimated_turns: 100, decomposition_required: true, rationale: 'Too big for one run.' };
const PACKAGES = [
  { id: 'WP1', title: 'Core types', depends_on: [], acceptance: ['Types compile.'], estimated_turns: 20, scope: 'Core types only.' },
  { id: 'WP2', title: 'Skid hook', depends_on: ['WP1'], acceptance: ['Skid uses the types.'], estimated_turns: 20, scope: 'Skid side only.' },
];

function planBody(packages = PACKAGES) {
  return `## Module plan\n\n${renderPackageTable(packages)}\n\n${workPackagesMarker({ execution: EXECUTION, work_packages: packages })}\n`;
}

/** A parent issue #10 with a pinned, unedited plan (comment 500) and a bot pin comment (501). */
function parentSeed({ plan = planBody(), pinSha = null } = {}) {
  const briefSha = sha256('brief text');
  const planSha = pinSha ?? sha256(plan);
  return {
    issue: { number: 10, title: 'Parent work', body: 'Parent body.', labels: [{ name: 'kind:systems' }, { name: 'area:skid' }], user: HUMAN, author_association: 'MEMBER', state: 'open' },
    comments: [
      { id: 500, body: plan, user: BOT },
      { id: 501, body: `<!-- cimmeria-factory:contract brief=7:${briefSha} plan=500:${planSha} amend=none -->`, user: BOT },
    ],
  };
}

function fakeGithub(seed, opts = {}) {
  const store = {
    issues: new Map(), comments: new Map(), subs: new Map(), blocked: new Map(), writes: [], nextNumber: 100, nextComment: 900,
  };
  store.issues.set(seed.issue.number, { ...seed.issue });
  store.comments.set(seed.issue.number, seed.comments.map((c) => ({ ...c })));
  const list = (map, n) => { if (!map.has(n)) map.set(n, []); return map.get(n); };
  const byId = (id) => [...store.issues.values()].find((i) => i.id === id);
  const gh = {
    repo: 'o/r',
    store,
    async req(method, path, body) {
      const p = path.replace('/repos/{repo}', '');
      if (method !== 'GET') store.writes.push(`${method} ${p}`);
      if (opts.fail?.(method, p, body)) throw new Error(`${method} ${path} -> 500: boom`);
      let m;
      if (method === 'GET' && (m = /^\/issues\/(\d+)$/.exec(p))) return { ...store.issues.get(+m[1]) };
      if (method === 'POST' && p === '/issues') {
        const n = store.nextNumber++;
        const issue = { number: n, id: n + 1000, title: body.title, body: body.body, labels: (body.labels ?? []).map((name) => ({ name })), user: BOT, author_association: 'MEMBER', state: 'open' };
        store.issues.set(n, issue);
        return { ...issue };
      }
      if (method === 'POST' && (m = /^\/issues\/(\d+)\/comments$/.exec(p))) {
        const c = { id: store.nextComment++, body: body.body, user: BOT };
        list(store.comments, +m[1]).push(c);
        return c;
      }
      if (method === 'POST' && (m = /^\/issues\/(\d+)\/labels$/.exec(p))) {
        const issue = store.issues.get(+m[1]);
        for (const name of body.labels) if (!issue.labels.some((l) => l.name === name)) issue.labels.push({ name });
        return issue.labels;
      }
      if (method === 'PATCH' && (m = /^\/issues\/(\d+)$/.exec(p))) {
        store.issues.get(+m[1]).body = body.body;
        return { ...store.issues.get(+m[1]) };
      }
      if (method === 'GET' && (m = /^\/issues\/(\d+)\/dependencies\/blocked_by$/.exec(p))) {
        return (store.blocked.get(+m[1]) ?? []).map((n) => ({ ...store.issues.get(n) }));
      }
      if (method === 'POST' && (m = /^\/issues\/(\d+)\/dependencies\/blocked_by$/.exec(p))) {
        const blocker = byId(body.issue_id);
        list(store.blocked, +m[1]).push(blocker.number);
        return { ...blocker };
      }
      if (method === 'POST' && (m = /^\/issues\/(\d+)\/sub_issues$/.exec(p))) {
        const child = byId(body.sub_issue_id);
        list(store.subs, +m[1]).push(child.number);
        return { ...child };
      }
      throw new Error(`fake: unhandled ${method} ${p}`);
    },
    async paged(path) {
      const p = path.replace('/repos/{repo}', '');
      const [pathname, query = ''] = p.split('?');
      let m;
      if ((m = /^\/issues\/(\d+)\/comments$/.exec(pathname))) return [...list(store.comments, +m[1])];
      if ((m = /^\/issues\/(\d+)\/sub_issues$/.exec(pathname))) return (store.subs.get(+m[1]) ?? []).map((n) => ({ ...store.issues.get(n) }));
      if (pathname === '/issues') {
        const want = new URLSearchParams(query).get('labels');
        return [...store.issues.values()].filter((i) => i.labels.some((l) => l.name === want)).map((i) => ({ ...i }));
      }
      throw new Error(`fake: unhandled paged ${p}`);
    },
  };
  return gh;
}

const childrenOf = (gh) => [...gh.store.issues.values()].filter((i) => i.number !== 10);

test('a fresh run creates one child per package in order, labels them, links and orders them', async () => {
  const gh = fakeGithub(parentSeed());
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, res.refused);
  assert.equal(res.children.length, 2);

  const [c1, c2] = childrenOf(gh);
  assert.equal(c1.title, 'Parent work — WP1: Core types');
  assert.equal(c2.title, 'Parent work — WP2: Skid hook');
  const created = gh.store.writes.filter((w) => w === 'POST /issues');
  assert.equal(created.length, 2);

  for (const c of [c1, c2]) {
    const names = c.labels.map((l) => l.name).sort();
    assert.deepEqual(names, ['area:skid', 'kind:systems', 'spec:ready']);
    assert.ok(!names.includes('spec:approved') && !names.includes('needs-spec') && !names.includes('needs-plan'));
    const comments = gh.store.comments.get(c.number).map((m) => m.body);
    assert.ok(comments.some((b) => b.startsWith('## Design brief')), 'brief comment on child');
    assert.ok(comments.some((b) => b.startsWith('## Module plan')), 'module plan comment on systems child');
    assert.ok(c.body.includes(packageMarker({ parent: 10, id: c === c1 ? 'WP1' : 'WP2', plan: sha256(planBody()) })), 'package marker in body');
  }

  assert.deepEqual(gh.store.subs.get(10), [c1.number, c2.number], 'native sub-issues in order');
  assert.deepEqual(gh.store.blocked.get(c2.number), [c1.number], 'WP2 is blocked by WP1');
  assert.equal(gh.store.blocked.get(c1.number), undefined, 'WP1 has no blocker');

  const parentComments = gh.store.comments.get(10).map((m) => m.body);
  assert.ok(parentComments.some((b) => b.includes('<!-- cimmeria-factory:decomposition plan=')), 'one parent listing comment');
  assert.ok(gh.store.issues.get(10).labels.some((l) => l.name === 'factory:decomposed'), 'parent carries factory:decomposed');
});

test('a second run creates nothing new', async () => {
  const gh = fakeGithub(parentSeed());
  await decompose(gh, { issue: 10 });
  const issuesBefore = gh.store.issues.size;
  const commentsBefore = [...gh.store.comments.values()].reduce((n, l) => n + l.length, 0);
  const subsBefore = JSON.stringify([...gh.store.subs]);
  const blockedBefore = JSON.stringify([...gh.store.blocked]);
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, res.refused);
  assert.equal(gh.store.issues.size, issuesBefore, 'no duplicate issues');
  assert.equal([...gh.store.comments.values()].reduce((n, l) => n + l.length, 0), commentsBefore, 'no duplicate comments');
  assert.equal(JSON.stringify([...gh.store.subs]), subsBefore, 'no duplicate sub-issue links');
  assert.equal(JSON.stringify([...gh.store.blocked]), blockedBefore, 'no duplicate blocked-by edges');
});

test('a partial failure is resumed: the rerun creates only the missing child', async () => {
  let failSecondCreate = true;
  const gh = fakeGithub(parentSeed(), {
    fail: (method, p) => {
      if (method === 'POST' && p === '/issues' && failSecondCreate) {
        failSecondCreate = false;
        return true;
      }
      return false;
    },
  });
  await assert.rejects(decompose(gh, { issue: 10 }), /boom/);
  assert.equal(childrenOf(gh).length, 0, 'the first create failed before any child existed');

  // The rerun has no injected failure: it must finish the set without duplicating anything.
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, res.refused);
  assert.equal(childrenOf(gh).length, 2, 'both children exist after the rerun, none duplicated');
  assert.deepEqual(gh.store.subs.get(10), childrenOf(gh).map((c) => c.number));
});

test('a child created before a crash is not created again', async () => {
  let failOnSecond = false;
  const gh = fakeGithub(parentSeed(), {
    fail: (method, p) => {
      if (method === 'POST' && p === '/issues') {
        if (failOnSecond) { failOnSecond = false; return true; }
        failOnSecond = true;
      }
      return false;
    },
  });
  await assert.rejects(decompose(gh, { issue: 10 }), /boom/);
  assert.equal(childrenOf(gh).length, 1, 'WP1 exists, WP2 failed');
  const wp1 = childrenOf(gh)[0].number;

  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, res.refused);
  assert.equal(childrenOf(gh).length, 2);
  assert.equal(childrenOf(gh)[0].number, wp1, 'WP1 was reused, not recreated');
  assert.deepEqual(gh.store.blocked.get(childrenOf(gh)[1].number), [wp1]);
});

test('a link failure falls back to a text dependency line and the job still passes', async () => {
  const gh = fakeGithub(parentSeed(), {
    fail: (method, p) => method === 'POST' && /dependencies\/blocked_by$/.test(p),
  });
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, 'a failed link never fails the job');
  assert.ok(res.failures.length >= 1, 'the failure is recorded');
  const [, c2] = childrenOf(gh);
  assert.match(c2.body, /Depends on #\d+/);
  assert.match(c2.body, new RegExp(`Depends on #${childrenOf(gh)[0].number}\\b`));
});

test('a sub-issue link failure is recorded and does not fail the run', async () => {
  const gh = fakeGithub(parentSeed(), { fail: (method, p) => method === 'POST' && /sub_issues$/.test(p) });
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true);
  assert.ok(res.failures.some((f) => /sub_issues/.test(f)));
  assert.equal(gh.store.subs.get(10), undefined);
});

test('dry run writes nothing', async () => {
  const gh = fakeGithub(parentSeed());
  const before = JSON.stringify({ issues: [...gh.store.issues], comments: [...gh.store.comments] });
  const res = await decompose(gh, { issue: 10, dryRun: true });
  assert.equal(res.ok, true, res.refused);
  assert.ok(res.actions.length > 0, 'the planned writes are listed');
  assert.deepEqual(gh.store.writes, [], 'no write call was made');
  assert.equal(JSON.stringify({ issues: [...gh.store.issues], comments: [...gh.store.comments] }), before);
});

test('a human issue that copies a real child marker is not adopted: the bot still creates WP1 fresh', async () => {
  const plan = sha256(planBody());
  const gh = fakeGithub(parentSeed());
  // A forged issue from a human, labelled like a systems child, carrying WP1's real marker (parent 10, the pinned plan sha).
  gh.store.issues.set(77, {
    number: 77, id: 1077, title: 'Forged WP1', body: `Copied.\n\n${packageMarker({ parent: 10, id: 'WP1', plan })}`,
    labels: [{ name: 'kind:systems' }], user: HUMAN, author_association: 'NONE', state: 'open',
  });
  const forgedBefore = JSON.stringify(gh.store.issues.get(77));

  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, true, res.refused);
  assert.equal(res.children.length, 2);
  assert.equal(JSON.stringify(gh.store.issues.get(77)), forgedBefore, 'the forged issue is untouched');
  assert.equal(gh.store.comments.get(77), undefined, 'no comment was written on the forged issue');
  assert.deepEqual(gh.store.subs.get(10).includes(77), false, 'the forged issue is not linked as a sub-issue');
  assert.equal(gh.store.writes.filter((w) => w === 'POST /issues').length, 2, 'both children are created fresh');
});

test('a plan block written by a human is refused: nothing is created', async () => {
  // findSpec can take a member's ## Module plan; its block is only the factory's to trust.
  const seed = parentSeed();
  seed.comments[0].user = HUMAN;
  const gh = fakeGithub(seed);
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, false);
  assert.match(res.refused, /not written by the factory/);
  assert.equal(childrenOf(gh).length, 0);
});

test('a plan comment with two work-packages blocks is refused as ambiguous', async () => {
  const twice = `${planBody()}\n${planBody([PACKAGES[0]])}`;
  const seed = parentSeed({ plan: twice });
  const gh = fakeGithub(seed);
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, false);
  assert.match(res.refused, /more than one work-packages block/);
  assert.equal(childrenOf(gh).length, 0);
});

test('an edited pinned plan is refused: nothing is created', async () => {
  const seed = parentSeed();
  seed.comments[0].body = seed.comments[0].body.replace('Types compile.', 'Something else.');
  const gh = fakeGithub(seed);
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, false);
  assert.match(res.refused, /edited after approval/);
  assert.equal(childrenOf(gh).length, 0);
});

test('a plan changed after children exist posts one notice and creates nothing more', async () => {
  const gh = fakeGithub(parentSeed());
  await decompose(gh, { issue: 10 });
  // The plan changed: a new approval pins a different plan with the same ids (so the old children carry a stale plan sha).
  const changed = planBody([{ ...PACKAGES[0], title: 'Core types v2' }, PACKAGES[1]]);
  const gh2 = fakeGithub(parentSeed({ plan: changed }));
  // Carry over the children only: the parent keeps its new pin and plan (copying its comments would re-pin the old plan).
  for (const [n, i] of gh.store.issues) if (n !== 10) gh2.store.issues.set(n, { ...i });
  for (const [n, c] of gh.store.comments) if (n !== 10) gh2.store.comments.set(n, c.map((x) => ({ ...x })));
  gh2.store.subs = new Map(gh.store.subs);
  gh2.store.blocked = new Map(gh.store.blocked);
  const issuesBefore = gh2.store.issues.size;
  const res = await decompose(gh2, { issue: 10 });
  assert.equal(res.ok, false);
  assert.match(res.refused, /plan changed/);
  assert.equal(gh2.store.issues.size, issuesBefore, 'nothing created');
  const notices = gh2.store.comments.get(10).filter((c) => c.body.includes('The plan changed after'));
  assert.equal(notices.length, 1);
  await decompose(gh2, { issue: 10 });
  assert.equal(gh2.store.comments.get(10).filter((c) => c.body.includes('The plan changed after')).length, 1, 'notice is posted once');
});

test('an invalid decomposition is refused with the failed rule named', async () => {
  const bad = [{ ...PACKAGES[0], depends_on: ['WP9'] }, PACKAGES[1]];
  const gh = fakeGithub(parentSeed({ plan: planBody(bad) }));
  const res = await decompose(gh, { issue: 10 });
  assert.equal(res.ok, false);
  assert.match(res.refused, /unknown-dependency/);
  assert.equal(childrenOf(gh).length, 0);
});

test('blockersOf lists only open blockers and fails closed on a read error', async () => {
  const gh = fakeGithub(parentSeed());
  gh.store.issues.set(40, { number: 40, id: 1040, title: 'open dep', body: '', labels: [], user: BOT, author_association: 'MEMBER', state: 'open' });
  gh.store.issues.set(41, { number: 41, id: 1041, title: 'closed dep', body: '', labels: [], user: BOT, author_association: 'MEMBER', state: 'closed' });
  gh.store.blocked.set(10, [40, 41]);
  assert.deepEqual(await blockersOf(gh, 10), { open: [40] });

  const broken = fakeGithub(parentSeed(), { fail: (method, p) => /blocked_by/.test(p) });
  const read = await blockersOf(broken, 10);
  assert.ok(read.error, 'a failed read is reported, not treated as no blockers');
  assert.equal(read.open, undefined);
});

test('inheritedLabels needs exactly one kind:* label', () => {
  assert.equal(inheritedLabels(['kind:systems', 'area:skid']).ok, true);
  assert.equal(inheritedLabels(['area:skid']).ok, false);
  assert.equal(inheritedLabels(['kind:systems', 'kind:bug']).ok, false);
});

test('pinnedPlan returns the pinned plan when unedited and an error when it is missing', () => {
  const seed = parentSeed();
  // pinnedPlan reads an issueContext-shaped object (comments carry `author`, not `user`).
  const ctx = { ...seed.issue, comments: seed.comments.map((c) => ({ id: c.id, author: c.user.login, body: c.body })) };
  const pinned = pinnedPlan(ctx);
  assert.equal(pinned.id, 500);
  assert.equal(pinned.error, undefined);
  assert.match(pinnedPlan({ comments: [] }).error, /no plan is pinned/);
});
