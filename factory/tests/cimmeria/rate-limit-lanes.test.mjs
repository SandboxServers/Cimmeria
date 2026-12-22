// Rate limits in the lanes with their own GitHub client (D-R4-36, D-R4-37): the notice, the rollup and the /factory command.
// The stubs refuse one write with a limit; `during` runs while the lane waits for it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runCommand } from '../../cimmeria/command-run.mjs';
import { reserve, setWaiter } from '../../cimmeria/outage.mjs';
import { runNotice } from '../../cimmeria/notice-run.mjs';
import { setRandom } from '../../cimmeria/rate-limit.mjs';
import { runRollup } from '../../cimmeria/rollup-run.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'cimmeria-factory[bot]';
const REPO = 'fixture/cimmeria';
const silent = () => {};

/** A rate-limit error whose wait runs `during`; with fits=false the wait does not fit the budget. */
const limit = (during = () => {}, fits = true) => Object.assign(new Error('write -> 403: secondary rate limit'), {
  status: 403, rateLimit: { seconds: 5, hold: async () => { during(); return fits; } },
});

/** A stub client: `read` answers a GET, `failFirst` is thrown by the first write, `sent` records every write. */
function stub(read, failFirst, paged = () => []) {
  const sent = [];
  return withLive({
    repo: REPO,
    sent,
    req: async (method, path, body) => {
      if (method === 'GET') return structuredClone(read(path));
      sent.push([method, path, body]);
      if (sent.length === 1 && failFirst) throw failFirst;
      return {};
    },
    paged: async (path) => structuredClone(paged(path)),
  });
}

// ---------- notice ----------

const NOTICE_ENV = { FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: BOT, ISSUE_NUMBER: '12' };
const packet = { number: 12, title: 'Packet', state: 'open', type: { name: 'Packet' }, body: '### Packet ID\n\nX-1\n' };

test('notice: a rate-limited comment is sent again and the run says created', async () => {
  const gh = stub(() => packet, limit());
  assert.deepEqual(await runNotice({ env: NOTICE_ENV, gh, say: silent }), { action: 'created', exit: 0 });
  assert.equal(gh.sent.length, 2);
});

test('notice: a pause set during the wait gives skip-paused after one send', async () => {
  const gh = stub(() => packet, limit(() => { gh.vars.FACTORY_PAUSED = '1'; }));
  assert.deepEqual(await runNotice({ env: NOTICE_ENV, gh, say: silent }), { action: 'skip-paused', exit: 0 });
  assert.equal(gh.sent.length, 1);
});

// ---------- rollup ----------

const ROLLUP_ENV = { FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: BOT, FACTORY_ROLLUP: '1' };
const issue = (number, body, state) => ({
  number, state, state_reason: state === 'closed' ? 'completed' : null, title: `Issue ${number}`, body, repository_url: `https://api.github.com/repos/${REPO}`, user: { login: 'alice' },
});
const WAVE = issue(2, '### Wave number\n\n2\n\n### Part of\n\n#1\n\n### Packets\n\n- [ ] #11 Packet eleven\n- [ ] #12 Packet twelve\n', 'open');
const PACKETS = [issue(11, '### Part of\n\n#2\n', 'open'), issue(12, '### Part of\n\n#2\n', 'closed')];

/** Runs the rollup for packet 12, just closed: its first write is the progress comment (the stub names no approver, so nothing is ticked). */
async function rollup(failFirst) {
  const gh = stub(
    (path) => [WAVE, ...PACKETS].find((i) => path.endsWith(`/issues/${i.number}`)),
    failFirst,
    (path) => (path.endsWith('/issues/2/sub_issues') ? PACKETS : []),
  );
  const event = { name: 'issues', payload: { issue: { number: 12 } } };
  return { gh, go: () => runRollup({ env: ROLLUP_ENV, event, gh, say: silent }) };
}

test('rollup: a rate-limited write is sent again and recorded once', async () => {
  const { gh, go } = await rollup(limit());
  const result = await go();
  assert.deepEqual(gh.sent[0], gh.sent[1]);
  assert.equal(result.writes.length, gh.sent.length - 1);
});

test('rollup: a pause set during the wait stops the run after one send', async () => {
  const { gh, go } = await rollup(limit(() => { gh.vars.FACTORY_PAUSED = '1'; }));
  const result = await go();
  assert.equal(result.action, 'off');
  assert.equal(gh.sent.length, 1);
});

test('rollup: a body edited while the tick waits is not overwritten', async () => {
  const wave = structuredClone(WAVE);
  const read = (path) => (path.includes('/collaborators/') ? { permission: 'admin' } : [wave, ...PACKETS].find((i) => path.endsWith(`/issues/${i.number}`)));
  const gh = stub(read, limit(() => { wave.body += '\nedited\n'; }), (path) => (path.endsWith('/issues/2/sub_issues') ? PACKETS : []));
  const event = { name: 'issues', payload: { issue: { number: 12 } } };
  await assert.rejects(runRollup({ env: ROLLUP_ENV, event, gh, say: silent }), /changed while the write waited/);
  assert.deepEqual(gh.sent.map(([method]) => method), ['PATCH']);
});

test('rollup: a write that the second run of the check refuses is not recorded', async () => {
  const { gh, go } = await rollup();
  const inner = gh.req;
  let reads = 0;
  gh.req = async (method, path, body) => {
    if (path.endsWith('/variables/FACTORY_PAUSED')) {
      reads += 1;
      if (reads === 1) reserve(1);
      else gh.vars.FACTORY_PAUSED = '1';
    }
    return inner(method, path, body);
  };
  const result = await go();
  assert.equal(result.action, 'off');
  assert.deepEqual(result.writes, []);
  assert.equal(gh.sent.length, 0);
});

// ---------- /factory command ----------

const COMMAND_ENV = {
  FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, ISSUE_NUMBER: '12', COMMENT_AUTHOR: 'boss', COMMENT_BODY: '/factory pause', GITHUB_RUN_ATTEMPT: '1',
};
const OPEN = [{ number: 5 }, { number: 7 }, { number: 8 }];
const commandReads = (path) => (path.includes('/permission') ? { role_name: 'maintain' } : path.includes('/issues?') ? OPEN : {});
const variables = () => {
  const sent = [];
  return { repo: REPO, sent, req: async (m, p, b) => { if (m === 'GET') return { name: 'FACTORY_PAUSED', value: '0' }; sent.push(b); return null; } };
};
/** A variables token whose first PATCH is rate limited; `sent` records each PATCH body. */
function limitedVariables(value) {
  const sent = [];
  return { sent, vars: { repo: REPO, sent, req: async (m, p, b) => {
    if (m === 'GET') return { name: 'FACTORY_PAUSED', value };
    sent.push(b);
    if (sent.length === 1) throw limit();
    return null;
  } } };
}

// These two run before the test below, which fakes Date and leaves the write clock in 2027.
test('/factory resume: a rate-limited resume to 0 is not sent again (D-R4-37)', async () => {
  const { sent, vars } = limitedVariables('1');
  const admin = (path) => (path.includes('/permission') ? { role_name: 'admin' } : commandReads(path));
  const result = await runCommand({ ...COMMAND_ENV, COMMENT_BODY: '/factory resume' }, { clients: { raw: stub(admin), vars }, log: silent });
  assert.equal(result.action, 'manual');
  assert.equal(sent.length, 1);
});

test('/factory pause: a rate-limited pause to 1 is still sent again', async () => {
  const { sent, vars } = limitedVariables('0');
  const result = await runCommand(COMMAND_ENV, { clients: { raw: stub(commandReads), vars }, log: silent });
  assert.equal(result.action, 'pause');
  assert.equal(sent.length, 2);
});

test('/factory pause: the pause write waits for nothing, and each later write comes a second after the last', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_800_000_000_000 });
  const waits = [];
  const previous = setWaiter(async (s) => { waits.push(s); t.mock.timers.tick(s * 1000); });
  setRandom(Math.random);
  try {
    const vars = variables();
    const inner = vars.req;
    vars.req = async (m, ...rest) => { if (m === 'PATCH') assert.deepEqual(waits, []); return inner(m, ...rest); };
    await runCommand(COMMAND_ENV, { clients: { raw: stub(commandReads), vars }, log: silent });
  } finally {
    setWaiter(previous);
  }
  assert.deepEqual(waits, [1]);
});
