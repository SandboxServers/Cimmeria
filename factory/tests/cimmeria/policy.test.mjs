// Cimmeria policy (C4, FR-17). Flipping the loadPolicy mode fallback from 'off' to 'shadow'
// fails the MODE_OFF and mode-parsing cases.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { admit, checkPaths, CODES, enforceEntry, filterWake, gateDecision, gateEffects, loadPolicy, MODES, PolicyRejection } from '../../cimmeria/policy.mjs';

const pol = (env = {}) => loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'fac-bot', ...env });
const throwingGh = { repo: 'o/r', req: () => { throw new Error('gh called'); }, paged: () => { throw new Error('gh called'); } };
const gh = ({ role = 'admin', events, roles } = {}) => ({
  repo: 'o/r',
  paged: async () => events ?? [{ event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } }],
  req: async (m, path) => {
    const login = decodeURIComponent(path.split('/').at(-2));
    const r = roles?.[login] ?? role;
    if (r === 'fail') throw new Error('404');
    return { role_name: r, permission: r };
  },
});
const issue = (o = {}) => ({ number: 7, title: 'A real title', body: 'x'.repeat(40), labels: [{ name: 'factory:opt-in' }], ...o });
const ev = (o = {}) => ({ event: 'issues', payload: { action: 'opened', sender: { login: 'human', type: 'User' }, issue: issue(), ...o } });
const code = async (e, p, g = gh()) => { const r = await admit(e, p, g); return r.ok ? 'OK' : r.rejection.code; };

test('mode parsing', () => {
  assert.equal(loadPolicy({}).mode, 'off');
  assert.equal(loadPolicy({ FACTORY_MODE: 'bogus' }).mode, 'off');
  for (const m of ['off', 'shadow', 'triage']) assert.equal(loadPolicy({ FACTORY_MODE: m }).mode, m);
  assert.equal(loadPolicy({ FACTORY_MODE: 'pilot' }).mode, 'off'); // pilot.enabled is false
  assert.equal(loadPolicy({ FACTORY_MODE: 'pilot' }, { ...loadPolicy({}), pilot: { enabled: true, ops: [] } }).mode, 'pilot'); // enabled in policy data
  assert.equal(pol().botLogin, 'fac-bot');
  assert.equal(loadPolicy({}).botLogin, null);
  assert.equal(loadPolicy({ FACTORY_PAUSED: '1' }).paused, true);
  assert.deepEqual(MODES, ['off', 'shadow', 'triage', 'pilot']);
  assert.equal(CODES.length, 16);
  assert.ok(new PolicyRejection({ code: 'MODE_OFF', reason: 'x' }) instanceof Error);
});

test('MODE_OFF makes no gh call', async () => {
  assert.equal(await code(ev(), loadPolicy({}), throwingGh), 'MODE_OFF');
});

test('admit: happy path and each rejection', async () => {
  const r = await admit(ev(), pol(), gh());
  assert.deepEqual(r, { ok: true, subject: { type: 'issue', number: 7 } });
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
  assert.equal(await code(ev({ issue: issue({ labels: [] }) }), pol()), 'NOT_OPTED_IN');
  assert.equal(await code(ev(), pol(), gh({ role: 'write' })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev(), pol(), gh({ role: 'maintain' })), 'OK');
  assert.equal(await code(ev({ action: 'edited', changes: { body: {} } }), pol()), 'STALE_APPROVAL');
  assert.equal(await code(ev({ issue: issue({ title: ' ' }) }), pol()), 'INCOMPLETE_PACKET');
  assert.equal(await code(ev({ issue: issue({ body: 'short' }) }), pol()), 'INCOMPLETE_PACKET');
  assert.equal(await code(ev({ issue: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:content' }] }) }), pol()), 'UNSUPPORTED_KIND');
  assert.equal(await code(ev({ issue: issue({ labels: [{ name: 'factory:opt-in' }, { name: 'kind:bug' }] }) }), pol()), 'OK');
});

test('admit order: a bot on an un-opted issue is BOT_LOOP', async () => {
  const e = ev({ sender: { login: 'x[bot]', type: 'Bot' }, issue: issue({ labels: [] }) });
  assert.equal(await code(e, pol()), 'BOT_LOOP');
});

test('approval lookup failure counts as UNAUTHORIZED_APPROVAL', async () => {
  assert.equal(await code(ev(), pol(), gh({ role: 'fail' })), 'UNAUTHORIZED_APPROVAL');
  const boom = { repo: 'o/r', paged: async () => { throw new Error('x'); }, req: async () => ({ role_name: 'admin' }) };
  assert.equal(await code(ev(), pol(), boom), 'UNAUTHORIZED_APPROVAL');
});

test('labeled event uses the sender as approver', async () => {
  const e = ev({ action: 'labeled', label: { name: 'factory:opt-in' }, sender: { login: 'boss', type: 'User' } });
  assert.equal(await code(e, pol(), { ...throwingGh, req: async () => ({ role_name: 'admin' }) }), 'OK');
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
  assert.equal(codeOf({ op: 'comment', issue: 7, body: `a ${hop}` }, [`old ${hop}`]), 'DUPLICATE_EFFECT');
  const dup = g([{ op: 'comment', issue: 7, body: 'same' }, { op: 'comment', issue: 7, body: 'same' }]);
  assert.equal(dup.kept.length, 1);
  assert.equal(dup.rejected[0].index, 1);
  assert.equal(dup.rejected[0].rejection.code, 'DUPLICATE_EFFECT');
  assert.equal(codeOf({ op: 'comment', issue: 7, body: 'x', files: ['factory/a.mjs'] }), 'PROHIBITED_PATH');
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
  const p = loadPolicy({ FACTORY_MODE: 'pilot' }, { ...loadPolicy({}), pilot: { enabled: true, ops: ['comment'] } });
  const r = gateEffects([{ op: 'comment', issue: 7, body: 'hi' }, { op: 'addLabels', issue: 7, labels: ['kind:bug'] }], { subject: { number: 7 } }, p);
  assert.equal(r.kept.length, 1);
  assert.equal(r.rejected[0].rejection.code, 'OP_NOT_ALLOWED');
});

test('latest labeled event decides the approver', async () => {
  const boss = { event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } };
  const rando = { event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'rando' } };
  const roles = { boss: 'admin', rando: 'write' };
  assert.equal(await code(ev(), pol(), gh({ roles, events: [boss, rando] })), 'UNAUTHORIZED_APPROVAL');
  assert.equal(await code(ev(), pol(), gh({ roles, events: [rando, boss] })), 'OK');
});

test('shadow keeps everything', () => {
  const effects = [{ op: 'close', issue: 9 }, { op: 'addLabels', issue: 9, labels: ['factory:ready'] }];
  const r = gateEffects(effects, { subject: { number: 7 } }, pol({ FACTORY_MODE: 'shadow' }));
  assert.equal(r.kept.length, 2);
  assert.deepEqual(r.rejected, []);
});

test('enforceEntry denies commands in every mode', () => {
  for (const m of MODES) {
    const p = loadPolicy({ FACTORY_MODE: m });
    assert.equal(enforceEntry('push', p).rejection.code, 'UNSUPPORTED_COMMAND');
    assert.deepEqual(enforceEntry('status', p), { proceed: true });
  }
});