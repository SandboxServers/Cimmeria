// Cimmeria policy (C4, FR-17). Flipping the loadPolicy mode fallback from 'off' to 'shadow'
// fails the MODE_OFF and mode-parsing cases.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { admit, checkPaths, CODES, enforceEntry, filterWake, gateDecision, gateEffects, loadPolicy, MODES, PolicyRejection } from '../../cimmeria/policy.mjs';

const pol = (env = {}) => loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'fac-bot', ...env });
const throwingGh = { repo: 'o/r', req: () => { throw new Error('gh called'); }, paged: () => { throw new Error('gh called'); } };
const issue = (o = {}) => ({ number: 7, title: 'A real title', body: 'x'.repeat(40), labels: [{ name: 'factory:opt-in' }], ...o });
const labeledBy = (login, created_at = '2026-01-01T00:00:00Z') => ({ event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login }, created_at });
// gh: the live issue (`live`) and the issue events/comments are what C9 reads; the sender is never consulted.
const gh = ({ role = 'admin', events, roles, live, comments = [] } = {}) => ({
  repo: 'o/r',
  paged: async (path) => (path.endsWith('/comments') ? comments : events ?? [labeledBy('boss')]),
  req: async (m, path) => {
    if (path.includes('FACTORY_PAUSED')) return { value: '0' };
    if (!path.includes('/collaborators/')) return live ?? issue();
    const login = decodeURIComponent(path.split('/').at(-2));
    const r = roles?.[login] ?? role;
    if (r === 'fail') throw new Error('404');
    return { role_name: r, permission: r };
  },
});
const ev = (o = {}) => ({ event: 'issues', payload: { action: 'opened', sender: { login: 'boss', type: 'User' }, issue: issue(), ...o } });
const code = async (e, p, g = gh()) => { const r = await admit(e, p, g); return r.ok ? 'OK' : r.rejection.code; };

test('mode parsing', () => {
  assert.equal(loadPolicy({}).mode, 'off');
  assert.equal(loadPolicy({ FACTORY_MODE: 'bogus' }).mode, 'off');
  for (const m of ['off', 'shadow', 'triage']) assert.equal(loadPolicy({ FACTORY_MODE: m, FACTORY_BOT_LOGIN: 'fac-bot' }).mode, m);
  assert.equal(loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: 'fac-bot' }).mode, 'off'); // pilot.enabled is false
  assert.equal(loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: 'fac-bot' }, { ...loadPolicy({}), pilot: { enabled: true, ops: [] } }).mode, 'pilot'); // enabled in policy data
  assert.equal(pol().botLogin, 'fac-bot');
  assert.equal(loadPolicy({}).botLogin, null);
  assert.equal(loadPolicy({ FACTORY_PAUSED: '1' }).paused, true);
  assert.deepEqual(MODES, ['off', 'shadow', 'triage', 'pilot']);
  assert.equal(CODES.length, 22);
  assert.ok(new PolicyRejection({ code: 'MODE_OFF', reason: 'x' }) instanceof Error);
});

test('MODE_OFF makes no gh call', async () => {
  assert.equal(await code(ev(), loadPolicy({}), throwingGh), 'MODE_OFF');
});

// pauseGh: the live gh with the repo pause variable answered by `variable()` (FR-41.2: admission reads it when gh is present).
const pauseGh = (variable) => {
  const base = gh();
  return { ...base, req: async (m, p, b) => (p.includes('FACTORY_PAUSED') ? variable() : base.req(m, p, b)) };
};

test('N2 admit refuses PAUSED when the pause variable says paused or cannot be read', async () => {
  assert.equal(await code(ev(), pol(), pauseGh(() => ({ value: '1' }))), 'PAUSED');
  assert.equal(await code(ev(), pol(), pauseGh(() => { throw new Error('GET /repos/o/r/actions/variables/FACTORY_PAUSED -> 500: boom'); })), 'PAUSED');
  assert.equal(await code(ev(), pol(), pauseGh(() => { throw new Error('GET /repos/o/r/actions/variables/FACTORY_PAUSED -> 404: Not Found'); })), 'PAUSED');
  assert.equal(await code(ev(), pol(), pauseGh(() => ({ value: '0' }))), 'OK');
});

test('admit: happy path and each rejection', async () => {
  const r = await admit(ev(), pol(), gh());
  assert.equal(r.ok, true);
  assert.deepEqual(r.subject, { type: 'issue', number: 7, generation: { id: undefined, createdAt: '2026-01-01T00:00:00Z', actor: 'boss' }, approval: approvalRecord(issue(), 'triage', pol()) });
  assert.equal(r.input.payload.action, 'opened');
  // The opt-in labeled event is normalised to opened for the donor route (C9 routeInput).
  const labeledOk = await admit(ev({ action: 'labeled', label: { name: 'factory:opt-in' } }), pol(), gh());
  assert.equal(labeledOk.input.payload.action, 'opened');
  assert.equal(await code(ev(), pol({ FACTORY_PAUSED: '1' })), 'PAUSED');
  assert.equal(await code(ev({ sender: { login: 'x[bot]', type: 'Bot' } }), pol()), 'BOT_LOOP');
  assert.equal(await code(ev({ sender: { login: 'fac-bot', type: 'User' } }), pol()), 'BOT_LOOP');
  assert.equal(await code(ev({ sender: { login: 'FAC-BOT', type: 'User' } }), pol()), 'BOT_LOOP');
  assert.equal(await code(ev({ issue: issue({ body: '<!-- cimmeria-factory:hop=1 --> ' + 'x'.repeat(30) }) }), pol()), 'BOT_LOOP');
  assert.equal(await code({ event: 'issue_comment', payload: { action: 'created', sender: { login: 'human', type: 'User' }, comment: { body: 'hello there' }, issue: issue({ body: '<!-- cimmeria-factory:hop=1 --> ' + 'x'.repeat(30) }) } }, pol()), 'BOT_LOOP');
  assert.equal(await code(ev({ sender: {} }), pol()), 'UNTRUSTED_ACTOR');
  assert.equal(await code(ev({ pull_request: { head: { repo: { fork: true } } } }), pol()), 'UNTRUSTED_ACTOR');
  assert.equal(await code(ev({ pull_request: { head: { repo: null } } }), pol()), 'UNTRUSTED_ACTOR');
  assert.equal(await code({ ...ev(), event: 'constructor' }, pol()), 'UNSUPPORTED_ROUTE');
  assert.equal(await code(ev({ action: 'closed' }), pol()), 'UNSUPPORTED_ROUTE');
  assert.equal(await code({ ...ev(), event: 'pull_request' }, pol()), 'UNSUPPORTED_ROUTE');
  assert.equal(await code(ev(), pol(), gh({ live: issue({ labels: [] }) })), 'NOT_OPTED_IN');
  assert.equal(await code(ev(), pol(), gh({ role: 'triage' })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev(), pol(), gh({ role: 'maintain' })), 'OK');
  assert.equal(await code(ev(), pol(), gh({ role: 'write' })), 'OK');
  assert.equal(await code(ev({ action: 'edited', changes: { body: {} } }), pol()), 'STALE_APPROVAL');
  assert.equal(await code(ev(), pol(), gh({ live: issue({ title: ' ' }) })), 'INCOMPLETE_PACKET');
  assert.equal(await code(ev(), pol(), gh({ live: issue({ body: 'short' }) })), 'INCOMPLETE_PACKET');
  assert.equal(await code(ev(), pol(), gh({ live: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:content' }] }) })), 'UNSUPPORTED_KIND');
  assert.equal(await code(ev(), pol(), gh({ live: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:bug' }] }) })), 'OK');
});

test('admit order: a bot on an un-opted issue is BOT_LOOP', async () => {
  const e = ev({ sender: { login: 'x[bot]', type: 'Bot' }, issue: issue({ labels: [] }) });
  assert.equal(await code(e, pol()), 'BOT_LOOP');
});

test('approval lookup failure counts as UNAUTHORIZED_APPROVAL', async () => {
  assert.equal(await code(ev(), pol(), gh({ role: 'fail' })), 'UNAUTHORIZED_APPROVAL');
  // The pause variable reads '0' in these two (a missing one is PAUSED, C42), so the approval-unreadable refusal is what they test (FR-41.2).
  const isPauseRead = (p) => p.includes('FACTORY_PAUSED');
  const base = gh();
  const boom = { ...base, paged: async () => { throw new Error('x'); }, req: async (m, p, b) => { if (isPauseRead(p)) return { value: '0' }; return base.req(m, p, b); } };
  assert.equal(await code(ev(), pol(), boom), 'UNAUTHORIZED_APPROVAL');
  const liveBoom = { ...gh(), req: async (m, p) => { if (isPauseRead(p)) return { value: '0' }; throw new Error('x'); } };
  assert.equal(await code(ev(), pol(), liveBoom), 'UNAUTHORIZED_APPROVAL');
});

test('the generation actor is the approver, not the event sender', async () => {
  const human = { sender: { login: 'human', type: 'User' } };
  const boss = { sender: { login: 'boss', type: 'User' } };
  // D-FW60: delivery evidence binds to the generation actor, so a sender other than the actor (here an approver's label replayed by someone else) is refused.
  assert.equal(await code(ev(human), pol(), gh({ events: [labeledBy('boss')] })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev(boss), pol(), gh({ events: [labeledBy('rando')], roles: { rando: 'triage' } })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev({ sender: { login: 'rando', type: 'User' } }), pol(), gh({ events: [labeledBy('rando')], roles: { rando: 'triage' } })), 'UNAUTHORIZED_APPROVAL'); // sender equals the actor, so only the approver role refuses
  assert.equal(await code(ev(boss), pol(), gh({ events: [labeledBy('boss')] })), 'OK');
});

test('a labeled event with no visible generation is UNAUTHORIZED_APPROVAL', async () => {
  assert.equal(await code(ev(), pol(), gh({ events: [] })), 'UNAUTHORIZED_APPROVAL');
  const unlabeled = [labeledBy('boss'), { event: 'unlabeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } }];
  assert.equal(await code(ev(), pol(), gh({ events: unlabeled })), 'UNAUTHORIZED_APPROVAL');
});

test('a failed live issue read is UNAUTHORIZED_APPROVAL even when the payload carries no label', async () => {
  const g = { ...gh(), req: async (m, p) => { if (p.includes('FACTORY_PAUSED')) return { value: '0' }; throw new Error('boom'); } };
  assert.equal(await code(ev({ issue: issue({ labels: [] }) }), pol(), g), 'UNAUTHORIZED_APPROVAL');
});

test('a failed comment lookup is UNAUTHORIZED_APPROVAL, not a throw', async () => {
  const g = gh();
  const noComments = { ...g, paged: async (path) => { if (path.endsWith('/comments')) throw new Error('boom'); return g.paged(path); } };
  assert.equal(await code(ev(), pol(), noComments), 'UNAUTHORIZED_APPROVAL');
});

test('a generation already triaged by the bot is DUPLICATE_EVENT; a newer generation is not', async () => {
  const hop = '<!-- cimmeria-factory:hop=1 agent=triage -->';
  const hopOnly = { user: { login: 'fac-bot' }, body: `done ${hop}`, created_at: '2026-01-01T00:30:00Z' };
  // Completion evidence is the completed triage claim (FR-33.4); the hop marker alone no longer counts.
  const claim = 'v=1 gen=1 agent=triage attempt=1 run=local at=2026-01-01T00:30:00Z exp=2026-01-01T01:30:00Z input=x state=completed';
  const triaged = { ...hopOnly, body: `${hopOnly.body}\n<!-- cimmeria-factory:claim ${claim} -->` };
  const p = pol({ FACTORY_BOT_LOGIN: 'fac-bot' });
  assert.equal(await code(ev(), p, gh({ comments: [triaged] })), 'DUPLICATE_EVENT');
  assert.equal(await code(ev(), p, gh({ comments: [hopOnly] })), 'OK');
  // GitHub logins are case-insensitive, so a differently cased bot login still counts as the factory bot.
  assert.equal(await code(ev(), p, gh({ comments: [{ ...triaged, user: { login: 'FAC-BOT' } }] })), 'DUPLICATE_EVENT');
  // The agent marker is matched as a whole token: agent=triage-x is not a triage hop.
  assert.equal(await code(ev(), p, gh({ comments: [{ ...triaged, body: 'x <!-- cimmeria-factory:hop=1 agent=triage-x -->' }] })), 'OK');
  // The comment predates the generation (a re-add after the triage), so this generation may wake triage.
  const readd = [labeledBy('boss', '2026-01-01T00:00:00Z'), { event: 'unlabeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } }, labeledBy('boss', '2026-01-01T01:00:00Z')];
  assert.equal(await code(ev(), p, gh({ events: readd, comments: [triaged] })), 'OK');
  // A triage comment from anyone but the factory bot does not count.
  assert.equal(await code(ev(), p, gh({ comments: [{ ...triaged, user: { login: 'human' } }] })), 'OK');
});

test('gateDecision and filterWake', () => {
  assert.equal(gateDecision({ agent: 'triage', dispatchType: 'issue.opened' }, pol()).ok, true);
  assert.equal(gateDecision({ agent: 'implementer' }, pol()).rejection.code, 'UNSUPPORTED_ROUTE');
  assert.equal(gateDecision({ agent: 'verify' }, pol({ FACTORY_MODE: 'shadow' })).rejection.code, 'UNSUPPORTED_ROUTE');
  assert.equal(gateDecision({ agent: 'triage', dispatchType: 'playtest.finished' }, pol()).rejection.code, 'UNSUPPORTED_ROUTE');
  assert.equal(gateDecision({ agent: 'triage', dispatchType: 'unreal.reported' }, pol()).ok, false);
  const f = filterWake([{ agent: 'triage' }, { agent: 'verify' }], pol());
  assert.equal(f.kept.length, 1);
  assert.equal(f.rejected[0].wake.agent, 'verify');
});

test('prohibitedPaths', () => {
  const p = pol();
  const bad = ['factory/lib/x.mjs', '.github/workflows/a.yml', '.claude/agents/a.md', '.claude/skills/s', '.claude/settings.json',
    'tools/ci-runners/a', 'tools/build-lane/lane.ps1', 'release/a', 'releases/a', 'game/sgw/a', 'external/x', 'db/scripts/m.sql',
    'a/../factory/x.mjs', './/factory/x', '/factory/x', '../factory/x', 'Factory/lib/x', '.GitHub/workflows/a.yml',
    'C:/factory/x', 'C:\\x\\y', 'factory./x', 'factory /x', '.github./w', 'crates/x\u0000.rs', 'crates/x.rs:stream',
    '/crates/x.rs', '//server/share/a'];
  for (const f of bad) assert.equal(checkPaths([f], p)[0]?.code, 'PROHIBITED_PATH', f);
  assert.deepEqual(checkPaths(['crates/x.rs'], p), []);
});

test('triage gateEffects', () => {
  const p = pol();
  const subject = { type: 'issue', number: 7 };
  const g = (effects, existingTexts) => gateEffects(effects, { subject, existingTexts }, p);
  const okSet = g([{ op: 'comment', issue: 7, body: 'hi' }, { op: 'addLabels', issue: 7, labels: ['kind:bug'] }]);
  assert.equal(okSet.kept.length, 2);
  const codeOf = (e, t) => g([e], t).rejected[0]?.rejection.code;
  assert.equal(codeOf({ op: 'close', issue: 7 }), 'OP_NOT_ALLOWED');
  assert.equal(codeOf({ op: 'addLabels', issue: 7, labels: ['factory:ready'] }), 'LABEL_NOT_ALLOWED');
  assert.equal(codeOf({ op: 'comment', issue: 8, body: 'x' }), 'OP_NOT_ALLOWED');
  assert.equal(codeOf({ op: 'comment', body: 'x' }), 'OP_NOT_ALLOWED');
  assert.equal(codeOf({ op: 'comment', issue: 7, pr: 99, body: 'x' }), 'OP_NOT_ALLOWED');
  const hop = '<!-- cimmeria-factory:hop=2 -->';
  const hopDup = g([{ op: 'comment', issue: 7, body: `a ${hop}` }], [`old ${hop}`]);
  assert.equal(hopDup.dropped[0].rejection.code, 'DUPLICATE_EFFECT');
  assert.deepEqual(hopDup.rejected, []);
  const dup = g([{ op: 'comment', issue: 7, body: 'same' }, { op: 'comment', issue: 7, body: 'same' }]);
  assert.equal(dup.kept.length, 1);
  assert.equal(dup.dropped[0].index, 1);
  assert.equal(dup.dropped[0].rejection.code, 'DUPLICATE_EFFECT');
  assert.deepEqual(dup.rejected, []);
  assert.equal(codeOf({ op: 'comment', issue: 7, body: 'x', files: ['factory/a.mjs'] }), 'PROHIBITED_PATH');
});

test('IT-12: needs-info and needs-lab-slot are proposable on a triage subject; ready-for-agent still refused', () => {
  const p = pol();
  const subject = { type: 'issue', number: 7 };
  const g = (effects) => gateEffects(effects, { subject }, p);
  for (const l of ['needs-info', 'needs-lab-slot']) {
    const r = g([{ op: 'addLabels', issue: 7, labels: [l] }]);
    assert.deepEqual(r.kept, [{ op: 'addLabels', issue: 7, labels: [l] }], l);
    assert.equal(r.rejected.length, 0, l);
  }
  const refused = g([{ op: 'addLabels', issue: 7, labels: ['ready-for-agent'] }]);
  assert.equal(refused.rejected[0].rejection.code, 'LABEL_NOT_ALLOWED');
});

test('malformed agent effects are rejected without throwing', () => {
  const g = (effects) => gateEffects(effects, { subject: { number: 7 } }, pol());
  for (const e of [null, { op: 5 }, { op: 'addLabels', issue: 7, labels: 'factory:ready' }, { op: 'addLabels', issue: 7 },
    { op: 'comment', issue: 7, body: 'x', files: 'factory/a' }, { op: 'comment', issue: 7, body: 'x', paths: null },
    { op: 'comment', issue: 7, body: 'x', files: [['factory/a']] }, { op: 'comment', issue: 7, body: 'x', files: [7] },
    { op: 'comment', issue: 7, body: 'x', path: ['factory/a'] }]) {
    assert.equal(g([e]).rejected[0]?.rejection.code, 'MALFORMED_RESULT', JSON.stringify(e));
  }
  assert.equal(g([{ op: 'comment', issue: 7, body: 'x', files: [{ path: 'factory/a' }] }]).rejected[0]?.rejection.code, 'PROHIBITED_PATH');
  assert.equal(g([{ op: 'comment', issue: 7, body: 'x', path: 'factory/a' }]).rejected[0]?.rejection.code, 'PROHIBITED_PATH');
  assert.equal(g([{ op: 'comment', issue: 7, body: 'x', file: 'factory/a' }]).rejected[0]?.rejection.code, 'PROHIBITED_PATH');
  assert.equal(gateEffects('comment', { subject: { number: 7 } }, pol()).rejected[0].rejection.code, 'MALFORMED_RESULT');
});

test('pilot gateEffects allows only the pilot ops', () => {
  const p = loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: 'fac-bot' }, { ...loadPolicy({}), pilot: { enabled: true, ops: ['comment'] } });
  const r = gateEffects([{ op: 'comment', issue: 7, body: 'hi' }, { op: 'addLabels', issue: 7, labels: ['kind:bug'] }], { subject: { number: 7 } }, p);
  assert.deepEqual(r.kept, []);
  assert.equal(r.withheld, true);
  assert.equal(r.rejected[0].rejection.code, 'OP_NOT_ALLOWED');
});

test('C14: input kinds, result kinds and the addable labels', async () => {
  const two = gh({ live: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:bug' }, { name: 'kind:chore' }] }) });
  assert.equal(await code(ev(), pol(), two), 'UNSUPPORTED_KIND');
  const story = gh({ live: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:story' }] }) });
  assert.equal(await code(ev(), pol(), story), 'UNSUPPORTED_KIND');
  for (const kind of ['story', 'content']) {
    const r = gateEffects([{ op: 'comment', issue: 7, body: 'hi' }], { subject: { number: 7 }, kind }, pol());
    assert.equal(r.rejected[0].rejection.code, 'UNSUPPORTED_KIND');
    assert.deepEqual(r.kept, []);
  }
  assert.equal(gateEffects([{ op: 'comment', issue: 7, body: 'hi' }], { subject: { number: 7 }, kind: 'bug' }, pol()).kept.length, 1);
  const addable = ['kind:bug', 'kind:systems', 'kind:chore', 'needs-spec'];
  for (const l of addable) assert.equal(gateEffects([{ op: 'addLabels', issue: 7, labels: [l] }], { subject: { number: 7 } }, pol()).kept.length, 1, l);
  for (const l of ['kind:content', 'kind:story', 'area:x', 'factory:ready']) {
    assert.equal(gateEffects([{ op: 'addLabels', issue: 7, labels: [l] }], { subject: { number: 7 } }, pol()).rejected[0].rejection.code, 'LABEL_NOT_ALLOWED', l);
  }
});

test('C14: the gate is atomic: one rejection withholds the whole plan, even when the invalid effect is last', () => {
  const subject = { number: 7 };
  const r = gateEffects([{ op: 'comment', issue: 7, body: 'hi' }, { op: 'addLabels', issue: 7, labels: ['area:x'] }], { subject }, pol());
  assert.equal(r.rejected[0].rejection.code, 'LABEL_NOT_ALLOWED');
  assert.deepEqual(r.kept, []);
  assert.equal(r.withheld, true);
  const last = gateEffects([{ op: 'comment', issue: 7, body: 'a' }, { op: 'comment', issue: 7, body: 'b' }, { op: 'close', issue: 7 }], { subject }, pol());
  assert.deepEqual(last.kept, []);
  assert.equal(last.rejected[0].index, 2);
  assert.equal(last.withheld, true);
  const clean = gateEffects([{ op: 'comment', issue: 7, body: 'a' }], { subject }, pol());
  assert.equal(clean.withheld, false);
});

test('latest labeled event decides the approver', async () => {
  const boss = { event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } };
  const rando = { event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'rando' } };
  const roles = { boss: 'admin', rando: 'triage' };
  assert.equal(await code(ev(), pol(), gh({ roles, events: [boss, rando] })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev(), pol(), gh({ roles, events: [rando, boss] })), 'OK');
});

test('shadow keeps everything', () => {
  const effects = [{ op: 'close', issue: 9 }, { op: 'addLabels', issue: 9, labels: ['factory:ready'] }];
  const r = gateEffects(effects, { subject: { number: 7 } }, pol({ FACTORY_MODE: 'shadow' }));
  assert.equal(r.kept.length, 2);
  assert.deepEqual(r.rejected, []);
  assert.equal(r.withheld, false);
});

test('enforceEntry denies commands in every mode', () => {
  for (const m of MODES) {
    const p = loadPolicy({ FACTORY_MODE: m, FACTORY_BOT_LOGIN: 'fac-bot' });
    assert.equal(enforceEntry('push', p).rejection.code, 'UNSUPPORTED_COMMAND');
    assert.deepEqual(enforceEntry('trace', p), { proceed: true });
    assert.equal(enforceEntry('status', p).rejection.code, 'UNSUPPORTED_COMMAND');
  }
});
test('FR-34 N1: the gate refuses a removeLabel that the factory does not own, withholding the whole plan', () => {
  const subject = { number: 7 };
  for (const l of ['area:x', 'blocker']) {
    const r = gateEffects([{ op: 'comment', issue: 7, body: 'hi' }, { op: 'removeLabel', issue: 7, label: l }], { subject }, pol());
    assert.equal(r.rejected[0].rejection.code, 'LABEL_NOT_ALLOWED', l);
    assert.deepEqual(r.kept, []);
    assert.equal(r.withheld, true);
  }
  assert.equal(gateEffects([{ op: 'removeLabel', issue: 7, label: 'kind:content' }], { subject }, pol()).kept.length, 1);
});

test('FR-34 D1: blocker is not addable in triage (four names, D-FR25)', () => {
  const r = gateEffects([{ op: 'addLabels', issue: 7, labels: ['blocker'] }], { subject: { number: 7 } }, pol());
  assert.equal(r.rejected[0].rejection.code, 'LABEL_NOT_ALLOWED');
  assert.deepEqual(r.kept, []);
});

test('FR-34 D3: triage.labels and vocabulary.addable cannot drift apart', () => {
  const p = pol();
  assert.deepEqual(p.triage.labels, p.vocabulary.addable.map((l) => '^' + l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
});
