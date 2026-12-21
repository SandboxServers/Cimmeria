// W4-05 (D-FW52): triage reads only the factory's and approvers' comments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approvedComments, contextKeptLine, promptProjectOnly } from '../../cimmeria/triage-context.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { projectOnlyFor } from '../../lib/routes.mjs';
import { freshState, session } from './review2-helpers.mjs';

const BOT = process.env.FACTORY_BOT_LOGIN;

// A fake GitHub client: alice is a maintainer, bob a reader, carol's lookup fails. Counts every call.
function fakeGh() {
  const calls = [];
  const gh = {
    repo: 'o/r',
    calls,
    req: async (method, path) => {
      calls.push(path);
      if (path === '/repos/{repo}/collaborators/alice/permission') return { role_name: 'maintain' };
      if (path === '/repos/{repo}/collaborators/bob/permission') return { role_name: 'read' };
      throw new Error(`no permission for ${path}`);
    },
  };
  return gh;
}

const comment = (author, body = `${author} says`) => ({ author, body });

function fiveComments() {
  return {
    title: 'issue',
    body: 'the issue body',
    comments: [comment(BOT), comment('alice'), comment('bob'), comment('carol'), comment('alice', 'alice again')],
  };
}

test('approvedComments keeps the factory and approver comments and drops the rest', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const gh = fakeGh();
  const out = await approvedComments(fiveComments(), gh, policy);
  assert.equal(out.kept, 3);
  assert.equal(out.total, 5);
  assert.deepEqual(
    out.context.comments.map((c) => c.author),
    [BOT, 'alice', 'alice'],
  );
  assert.equal(out.context.body, 'the issue body');
  assert.equal(out.context.title, 'issue');
});

test('approvedComments reads each author permission once and never reads the factory itself', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const gh = fakeGh();
  await approvedComments(fiveComments(), gh, policy);
  const aliceReads = gh.calls.filter((p) => p.includes('/collaborators/alice/'));
  assert.equal(aliceReads.length, 1);
  assert.equal(gh.calls.filter((p) => p.includes(BOT)).length, 0);
  assert.equal(gh.calls.length, 3, 'one read each for alice, bob and carol');
});

test('approvedComments fails closed: a failed permission read drops that comment', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const out = await approvedComments(fiveComments(), fakeGh(), policy);
  assert.equal(out.context.comments.some((c) => c.author === 'carol'), false);
  assert.equal(out.context.comments.some((c) => c.author === 'bob'), false);
});

test('approvedComments on a context without comments keeps none and counts none', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const out = await approvedComments({ title: 'x', body: 'y' }, fakeGh(), policy);
  assert.deepEqual(out.context.comments, []);
  assert.equal(out.kept, 0);
  assert.equal(out.total, 0);
});

test('promptProjectOnly is true for triage whatever the lane', () => {
  assert.equal(promptProjectOnly('triage', {}, 'subject'), true);
  assert.equal(promptProjectOnly('triage', { lane: 'hosted' }, 'spec'), true);
});

test('promptProjectOnly leaves other agents to projectOnlyFor', () => {
  const w = { lane: 'hosted' };
  assert.equal(promptProjectOnly('spec-writer', w, 'subject'), projectOnlyFor('spec-writer', w, 'subject'));
  assert.equal(promptProjectOnly('code-reviewer', { lane: 'windows' }, 'subject'), true);
});

test('contextKeptLine names the kept and total counts in the logged text', () => {
  assert.equal(
    contextKeptLine({ kept: 3, total: 5 }),
    'factory context: kept 3 of 5 comments (approvers and the factory)',
  );
});

test('run.mjs wires triage context and the project-only prompt (static pin)', () => {
  const src = readFileSync(new URL('../../commands/run.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('approvedComments(context, gh, loadPolicy())'), 'approvedComments wiring');
  assert.ok(src.includes('promptProjectOnly(agent, w, contextRole)'), 'promptProjectOnly call');
  assert.ok(src.includes("IMPLEMENTERS.includes(agent) || agent === 'triage'"), 'triage stops when its issue cannot be read');
  assert.ok(src.includes("agent === 'triage' && isRateLimit(e)"), 'a rate-limited triage read defers');
});

test('triage stops when its issue cannot be read (not a rate limit)', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    delete s.fake.state.issues['12'];
    const r = await s.run();
    assert.equal(r.models, 0);
    assert.match(r.stop ?? '', /^could not read issue #12 to check its contract: /);
    assert.doesNotMatch(r.stop ?? '', /^deferred:/, 'a read that is not a rate limit does not defer');
  } finally { await s.close(); }
});

// IT-13a: the form facts comment rides on the returned context only, by the bot login.
const BUG_BODY = '### What happened\n\nThe door stays shut after the patch.\n\n### Steps to reproduce\n\n\n\n'
  + '### Expected behaviour\n\nThe door opens.\n\n### Evidence and sources\n\n\n\n'
  + '### Client impact\n\nFree (server-side only)\n\n### Acceptance criteria\n\nThe door opens on use.\n\n';

test('approvedComments appends the facts comment by the bot login; the counts stay real', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const withBody = { title: 'issue', body: BUG_BODY, comments: [comment(BOT), comment('alice')] };
  const bodyless = { ...withBody, body: '' };
  const out = await approvedComments(withBody, fakeGh(), policy);
  const plain = await approvedComments(bodyless, fakeGh(), policy);
  assert.equal(out.kept, plain.kept);
  assert.equal(out.total, plain.total);
  assert.equal(out.context.comments.length, plain.context.comments.length + 1);
  const last = out.context.comments.at(-1);
  assert.equal(last.author, BOT);
  assert.equal(last.id, null);
  assert.equal(
    last.body,
    'Form facts (deterministic): form=bug; kind=bug; systems=-; advisors=-; lab=none; host=-; '
      + 'gaps=repro:empty, evidence:empty',
  );
});

test('approvedComments appends nothing when the bot login is null', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow' });
  assert.equal(policy.botLogin, null);
  const context = { title: 'issue', body: BUG_BODY, comments: [comment('alice')] };
  const out = await approvedComments(context, fakeGh(), policy);
  assert.equal(out.context.comments.length, out.kept);
  assert.deepEqual(out.context.comments.map((c) => c.author), ['alice']);
});

// IT-13a: the facts gaps match the admission gate's: the linked decision and a qualified ref count.
test('approvedComments reads the linked decision as admission does: no decision gap', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  const gh = fakeGh();
  const base = gh.req;
  gh.req = async (method, path) => (path === '/repos/{repo}/issues/5'
    ? { state: 'closed', state_reason: 'completed', body: '### Decision needed\n\nShip a client patch?\n' }
    : base(method, path));
  for (const [client, ref] of [['Needs a client patch', '#5'], ['Free (server-side only)', 'o/r#5']]) {
    const body = `${BUG_BODY.replace('Free (server-side only)', client)}### Approving decision\n\n${ref}\n`;
    const out = await approvedComments({ title: 'issue', body, comments: [] }, gh, policy);
    assert.match(out.context.comments.at(-1).body, /gaps=repro:empty, evidence:empty$/);
  }
});
