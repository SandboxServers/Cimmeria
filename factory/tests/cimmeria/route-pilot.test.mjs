// FR-41: outside pilot, `route` makes no side effect of its own. The entry's admission refuses these events first,
// so each case calls cmdRoute directly (as a future, wider admission would) and counts every transport call.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { routeGate } from '../../cimmeria/entry.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { setTransportFactory, setRouteGate } from '../../commands/shared.mjs';
import { cmdRoute } from '../../commands/route.mjs';

const STATE = JSON.parse(readFileSync(fileURLToPath(new URL('../fixtures/cimmeria/traces/triage-opted-in.json', import.meta.url)), 'utf8')).state;
const maintainer = { login: 'fixture-maintainer', type: 'User' };
const issue = { number: 12, title: STATE.issues[12].title, body: STATE.issues[12].body, user: maintainer, labels: [{ name: 'factory:opt-in' }] };

/** Runs cmdRoute in triage with a recording transport; returns every transport call and the parsed outputs. */
async function routeInTriage(event, payload) {
  const keys = ['FACTORY_MODE', 'FACTORY_BOT_LOGIN', 'GITHUB_OUTPUT'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = mkdtempSync(join(tmpdir(), 'route-pilot-'));
  const out = join(dir, 'output');
  const calls = [];
  try {
    Object.assign(process.env, { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', GITHUB_OUTPUT: out });
    writeFileSync(out, '');
    writeFileSync(join(dir, 'event.json'), JSON.stringify(payload));
    const fake = createFakeGitHub(structuredClone(STATE));
    const rec = (name) => (...args) => { calls.push(`${name} ${String(args[0])} ${String(args[1] ?? '')}`.trim()); return fake[name](...args); };
    setRouteGate(routeGate(loadPolicy(process.env), null));
    setTransportFactory(() => ({ repo: fake.repo, req: rec('req'), paged: rec('paged'), upload: rec('upload'), gql: rec('gql') }));
    await cmdRoute({ event, payload: join(dir, 'event.json') });
    const lines = Object.fromEntries(readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
    return { calls, lines };
  } finally {
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    setTransportFactory(null);
    setRouteGate(null);
    rmSync(dir, { recursive: true, force: true });
  }
}

test('outside pilot, route runs no close hook', async () => {
  const { calls, lines } = await routeInTriage('issues', { action: 'closed', sender: maintainer, issue: { ...issue, state: 'closed' } });
  assert.deepEqual(calls, []);
  assert.equal(lines.wake, '[]');
});

test('outside pilot, an issue comment is not answered', async () => {
  const comment = { id: 55, body: '/amend keep the cooldown fix small', user: maintainer, author_association: 'OWNER' };
  const { calls, lines } = await routeInTriage('issue_comment', { action: 'created', sender: maintainer, comment, issue });
  assert.deepEqual(calls, []);
  assert.equal(lines.wake, '[]');
  assert.equal(lines.count, '0');
});
