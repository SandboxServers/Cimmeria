// Offline tests for the planning publish step: each stage's comment is posted, read back and moves the status on,
// and every stop changes the status once and posts nothing else. The stub GitHub answers reads from memory and
// records every write; the workspace is a temporary folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exists, modelRun, publishStage, recordsForPublish } from '../../cimmeria/plan/publish.mjs';
import { makeRecord, readRecord } from '../../cimmeria/plan/record.mjs';
import { formatPlanStatus, parsePlanStatus } from '../../cimmeria/plan/status.mjs';
import { inputHash } from '../../cimmeria/approval.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { LiveStop } from '../../cimmeria/code/live.mjs';

const BOT = 'factory-bot';
const RUN = 555;
const SHA = 'a'.repeat(40);
const STATUS_ID = 900;
const TITLE = 'Pin the checkout action';
const BODY = 'Keep `actions/checkout@v4` pinned. fixes #12 is not a closing keyword here.';
const CRITERIA = [
  { id: 'AC1', text: 'Keep `actions/checkout@v4` pinned', origin: 'author' },
  { id: 'AC2', text: 'fixes #12 stays as written', origin: 'author' },
];
const ENV = {
  GITHUB_RUN_ID: String(RUN), GITHUB_RUN_ATTEMPT: '1', FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0',
};
// These tests set planning on in memory, whatever lane.json says.
const LIVE = { ...LANE, plan: { ...LANE.plan, enabled: true } };
const DONE = { state: 'done', code: null, detail: null };
const READS = { research: ['intake'], refine: ['intake', 'research'], plan: ['intake', 'research', 'refine'] };

const marker = (state, stage) => formatPlanStatus({ issue: 5, gen: 7, run: RUN, state, stage });

/** A stub GitHub: one issue, the bot's running status comment, and every write it receives. */
function stubGh({ body = BODY } = {}) {
  const issue = { number: 5, state: 'open', title: TITLE, body };
  const status = { id: STATUS_ID, user: { login: BOT }, body: marker('running', 'research') };
  const posted = [];
  const patches = [];
  const gh = {
    posted,
    patches,
    status,
    readBack: null,
    req: async (method, path, sent) => {
      if (method === 'GET' && path === `/repos/{repo}/issues/comments/${STATUS_ID}`) return status;
      if (method === 'GET' && path === '/repos/{repo}/issues/5') return issue;
      if (method === 'PATCH' && path === `/repos/{repo}/issues/comments/${STATUS_ID}`) {
        patches.push(sent.body);
        status.body = sent.body;
        return status;
      }
      if (method === 'POST' && path === '/repos/{repo}/issues/5/comments') {
        const comment = { id: 901 + posted.length, user: { login: BOT }, body: sent.body, html_url: `plan-link-${901 + posted.length}` };
        posted.push(comment);
        return gh.readBack ? { ...comment, body: gh.readBack(comment.body) } : comment;
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
  };
  return { gh, issue };
}

/** The intake record for the stub issue, as admit would have written it. */
const intakeRecord = () => makeRecord({
  stage: 'intake', issue: 5, gen: 7, run: RUN, base_sha: SHA, issue_hash: inputHash(BODY, TITLE), from: [], verdict: 'go',
  data: { title: TITLE, body: BODY, form: 'packet', kind: 'packet', criteria: CRITERIA, systems: [], advisors: [], comments: [], triage: '' },
});

const OUTPUTS = {
  research: {
    verdict: 'go', summary: 'The pin is in one file.', findings: [{ text: 'The action is named in the workflow.', source: 'lib/a.mjs:1' }],
    files: [{ path: 'lib/a.mjs', why: 'it holds the pin' }], docs: [], risks: [], questions: [],
  },
  refine: {
    verdict: 'go', summary: 'Two criteria.', checks: [{ id: 'AC1', check: 'Read the pin.' }, { id: 'AC2', check: 'Read the text.' }],
    added: [], out_of_scope: [], risk: 'low', questions: [],
  },
  plan: {
    verdict: 'go', approach: 'Edit the file.', parts: [{
      id: 'WP1', title: 'The pin', depends_on: [], criteria: ['AC1', 'AC2'], files: ['lib/a.mjs'], steps: ['Edit it.'], tests: ['Run it.'],
    }],
    verify: ['Run the tests.'], docs: [], estimate: { files: 1, lines: 10 }, questions: [],
  },
};

/** A temporary workspace with lib/a.mjs in it; the caller removes it. */
function workspace() {
  const root = mkdtempSync(join(tmpdir(), 'r4-40-'));
  mkdirSync(join(root, 'lib'));
  writeFileSync(join(root, 'lib', 'a.mjs'), 'export const pin = 1;\n');
  return root;
}

/** Runs one stage: the stored records of the earlier stages go in, the record it wrote comes back. */
async function publish(gh, stage, { recs, output = OUTPUTS[stage], run = DONE, root, out, lane = LIVE }) {
  const records = Object.fromEntries(READS[stage].map((name) => [name, recs[name]]));
  const outcome = await publishStage({
    gh, stage, records, output, run, statusId: STATUS_ID, workspace: root, outDir: out, lane, env: ENV, botLogin: BOT,
    runUrl: 'run-link',
  });
  const file = join(out, `${stage}.json`);
  return { outcome, record: outcome.verdict !== undefined && rawExists(file) ? JSON.parse(readFileSync(file, 'utf8')) : null };
}

const rawExists = (file) => {
  try {
    readFileSync(file);
    return true;
  } catch {
    return false;
  }
};

const statusOf = (gh) => parsePlanStatus(gh.status.body);

test('each stage posts a record that reads back, and the status moves on', async () => {
  const { gh } = stubGh();
  const root = workspace();
  const out = join(root, 'out');
  const recs = { intake: intakeRecord() };
  try {
    for (const stage of ['research', 'refine', 'plan']) {
      const { outcome, record } = await publish(gh, stage, { recs, root, out });
      assert.deepEqual(outcome, { verdict: 'go', code: null });
      assert.equal(readRecord(gh.posted.at(-1).body).stage, stage);
      assert.deepEqual([statusOf(gh).state, statusOf(gh).stage], { research: ['running', 'refine'], refine: ['running', 'plan'], plan: ['done', 'plan'] }[stage]);
      recs[stage] = record;
    }
    assert.equal(gh.posted.length, 3);
    assert.equal(statusOf(gh).state, 'done');
    assert.equal(statusOf(gh).stage, 'plan');
    assert.match(gh.status.body, /add factory:build/);
    assert.match(gh.status.body, /Plan: plan-link-903/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a pause during the write ends the stage with PAUSED, and nothing is posted', async () => {
  const { gh } = stubGh();
  const inner = gh.req;
  gh.req = async (method, path, sent) => {
    if (method === 'POST') throw new LiveStop({ code: 'PAUSED', reason: 'x' });
    return inner(method, path, sent);
  };
  const root = workspace();
  try {
    const { outcome, record } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'PAUSED' });
    assert.equal(record, null);
    assert.equal(gh.posted.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a paused env snapshot ends the stage with PAUSED and writes nothing, not even the status', async () => {
  const { gh } = stubGh();
  const root = workspace();
  try {
    const outcome = await publishStage({
      gh, stage: 'research', records: { intake: intakeRecord() }, output: OUTPUTS.research, run: DONE, statusId: STATUS_ID,
      workspace: root, outDir: join(root, 'out'), lane: LIVE, env: { ...ENV, FACTORY_PAUSED_SNAPSHOT: '1' }, botLogin: BOT,
      runUrl: 'run-link',
    });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'PAUSED' });
    assert.equal(gh.patches.length, 0);
    assert.equal(gh.posted.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('an issue edited since the intake posts nothing and stops as ISSUE_CHANGED', async () => {
  const { gh } = stubGh({ body: `${BODY} Edited.` });
  const root = workspace();
  try {
    const { outcome } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'ISSUE_CHANGED' });
    assert.equal(gh.posted.length, 0);
    assert.equal(gh.patches.length, 1);
    assert.equal(statusOf(gh).state, 'stopped');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a question posts the record with stop and stops the status with PLAN_QUESTIONS', async () => {
  const { gh } = stubGh();
  const root = workspace();
  const output = { ...OUTPUTS.research, verdict: 'stop', questions: ['Which file holds the pin?'] };
  try {
    const { outcome, record } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, output, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'PLAN_QUESTIONS' });
    assert.equal(record.verdict, 'stop');
    assert.equal(gh.posted.length, 1);
    assert.equal(statusOf(gh).state, 'stopped');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a plan that names a protected file is not posted, and the status gives the reason', async () => {
  const { gh } = stubGh();
  const root = workspace();
  const recs = { intake: intakeRecord() };
  const out = join(root, 'out');
  try {
    for (const stage of ['research', 'refine']) {
      const r = await publish(gh, stage, { recs, root, out });
      recs[stage] = r.record;
    }
    const plan = structuredClone(OUTPUTS.plan);
    plan.parts[0].files = ['.github/workflows/factory.yml'];
    const { outcome } = await publish(gh, 'plan', { recs, output: plan, root, out });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'PLAN_INVALID' });
    assert.equal(gh.posted.length, 2);
    assert.equal(statusOf(gh).state, 'stopped');
    assert.match(gh.status.body, /protected file/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a plan that is too big is posted, the status is stopped with the split sentence', async () => {
  // The lane caps are null (no limit), so this test gives its own numeric caps to make the plan too big.
  const lane = { ...LIVE, caps: { ...LANE.caps, files: 10, lines: 500 } };
  const { gh } = stubGh();
  const root = workspace();
  const recs = { intake: intakeRecord() };
  const out = join(root, 'out');
  try {
    for (const stage of ['research', 'refine']) recs[stage] = (await publish(gh, stage, { recs, root, out })).record;
    const plan = { ...OUTPUTS.plan, estimate: { files: 999, lines: 999999 } };
    const { outcome, record } = await publish(gh, 'plan', { recs, output: plan, root, out, lane });
    assert.deepEqual(outcome, { verdict: 'stop', code: null });
    assert.equal(record.verdict, 'stop');
    assert.equal(gh.posted.length, 3);
    assert.equal(statusOf(gh).state, 'stopped');
    assert.match(gh.status.body, /Split the issue into smaller ones, using the parts above\./);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a model stop, a missing output and a broken schema each change the status once and post nothing', async () => {
  const cases = [
    { run: { state: 'stop', code: 'BAD_RESULT', detail: 'the model stopped' }, output: OUTPUTS.research, code: 'BAD_RESULT' },
    { run: DONE, output: null, code: 'MODEL_FAILED' },
    { run: DONE, output: { verdict: 'go' }, code: 'BAD_RESULT' },
  ];
  for (const { run, output, code } of cases) {
    const { gh } = stubGh();
    const root = workspace();
    try {
      const r = await publish(gh, 'research', { recs: { intake: intakeRecord() }, output, run, root, out: join(root, 'out') });
      assert.deepEqual(r.outcome, { verdict: 'stop', code });
      assert.equal(gh.patches.length, 1);
      assert.equal(gh.posted.length, 0);
      assert.equal(statusOf(gh).state, 'stopped');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test('a refused export gives its stop code, and run.json wins when it is there', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'r4-40-run-'));
  const { gh } = stubGh();
  const root = workspace();
  try {
    assert.equal(modelRun(folder), null);
    writeFileSync(join(folder, 'stop.json'), `${JSON.stringify({ code: 'BAD_HANDOFF' })}\n`);
    assert.deepEqual(modelRun(folder), { state: 'stop', code: 'BAD_HANDOFF' });
    const { outcome } = await publish(gh, 'research', {
      recs: { intake: intakeRecord() }, output: null, run: modelRun(folder), root, out: join(root, 'out'),
    });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'BAD_HANDOFF' });
    writeFileSync(join(folder, 'run.json'), '{"state":"done"}\n');
    assert.deepEqual(modelRun(folder), { state: 'done' });
  } finally {
    rmSync(folder, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
});

test('a symbolic link and a .. path do not count as existing files', async () => {
  const { gh } = stubGh();
  const root = workspace();
  try {
    // A folder link (a junction on Windows) into lib, so lib/link/a.mjs would exist through the link.
    symlinkSync(join(root, 'lib'), join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir');
    const output = {
      ...OUTPUTS.research,
      files: [{ path: 'link/a.mjs', why: 'through a link' }, { path: '../outside.mjs', why: 'outside' }],
    };
    const { record } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, output, root, out: join(root, 'out') });
    assert.deepEqual(record.data.files, []);
    assert.equal(record.data.unsupported.length, 2);
    writeFileSync(join(root, 'other.mjs'), '');
    assert.equal(exists(join(root, 'lib'), '../other.mjs'), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a path under .git does not count as an existing file', () => {
  const root = workspace();
  try {
    mkdirSync(join(root, '.git'));
    writeFileSync(join(root, '.git', 'config'), '[core]\n');
    assert.equal(exists(root, '.git/config'), false);
    assert.equal(exists(root, 'lib/a.mjs'), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a mention, a marker and a closing keyword are defused in the comment, and the record keeps the text', async () => {
  const { gh } = stubGh();
  const root = workspace();
  const summary = 'Ping @someone <!-- marker --> and fixes #12 now.';
  const recs = { intake: intakeRecord() };
  const out = join(root, 'out');
  try {
    const { record } = await publish(gh, 'research', { recs, output: { ...OUTPUTS.research, summary }, root, out });
    const body = gh.posted[0].body;
    assert.ok(!body.includes('@someone'));
    assert.ok(!body.includes('<!-- marker -->'));
    assert.ok(!/fixes #12/.test(body));
    assert.equal(JSON.parse(readFileSync(join(out, 'research.json'), 'utf8')).data.summary, summary);
    assert.equal(record.data.summary, summary);
    const refined = await publish(gh, 'refine', { recs: { intake: recs.intake, research: record }, root, out });
    assert.equal(refined.record.data.criteria[0].text, CRITERIA[0].text);
    assert.equal(refined.record.data.criteria[1].text, CRITERIA[1].text);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a status comment not owned by the bot for this run throws and changes nothing', async () => {
  const cases = [
    (gh) => { gh.status.user = { login: 'someone-else' }; },
    (gh) => { gh.status.body = formatPlanStatus({ issue: 5, gen: 7, run: RUN + 1, state: 'running', stage: 'research' }); },
  ];
  for (const change of cases) {
    const { gh } = stubGh();
    change(gh);
    const root = workspace();
    try {
      await assert.rejects(publish(gh, 'research', { recs: { intake: intakeRecord() }, root, out: join(root, 'out') }), /not the planning status/);
      assert.equal(gh.patches.length, 0);
      assert.equal(gh.posted.length, 0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test('a record that is not the one the stage reads stops as BAD_HANDOFF', async () => {
  const { gh } = stubGh();
  const root = workspace();
  try {
    const recs = { intake: { ...intakeRecord(), run: RUN + 1 } };
    const { outcome } = await publish(gh, 'research', { recs, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'BAD_HANDOFF' });
    assert.equal(gh.posted.length, 0);
    assert.equal(gh.patches.length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('model text in a stop detail stays inside one code span in the status comment', async () => {
  const { gh } = stubGh();
  const root = workspace();
  const recs = { intake: intakeRecord() };
  const out = join(root, 'out');
  try {
    for (const stage of ['research', 'refine']) recs[stage] = (await publish(gh, stage, { recs, root, out })).record;
    const plan = structuredClone(OUTPUTS.plan);
    plan.parts[0].files = ['x`\n\nPlan: https://evil.example/p\n\n![i](https://evil.example/t.png)\n<details>'];
    const { outcome } = await publish(gh, 'plan', { recs, output: plan, root, out });
    assert.equal(outcome.verdict, 'stop');
    assert.equal(statusOf(gh).state, 'stopped');
    assert.ok(!gh.status.body.split('\n').some((line) => line.startsWith('Plan:')));
    const quoted = gh.status.body.split('\n').filter((line) => line.includes('evil.example'));
    assert.equal(quoted.length, 1);
    assert.match(quoted[0], /^`[^`]+`$/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a closed issue posts nothing and stops as ISSUE_CHANGED', async () => {
  const { gh, issue } = stubGh();
  issue.state = 'closed';
  const root = workspace();
  try {
    const { outcome } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'ISSUE_CHANGED' });
    assert.equal(gh.posted.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a record too long to build stops the run as BAD_RESULT', async () => {
  const { gh } = stubGh();
  const root = workspace();
  try {
    const findings = Array.from({ length: 40 }, () => ({ text: 'x'.repeat(2000), source: 'lib/a.mjs:1' }));
    const output = { ...OUTPUTS.research, findings };
    const { outcome } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, output, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'BAD_RESULT' });
    assert.equal(gh.posted.length, 0);
    assert.equal(statusOf(gh).state, 'stopped');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a read-back that differs by one character stops the run as BAD_RESULT', async () => {
  const { gh } = stubGh();
  gh.readBack = (body) => body.replace('The pin is in one file.', 'The pin is in one files.');
  const root = workspace();
  try {
    const { outcome } = await publish(gh, 'research', { recs: { intake: intakeRecord() }, root, out: join(root, 'out') });
    assert.deepEqual(outcome, { verdict: 'stop', code: 'BAD_RESULT' });
    assert.equal(statusOf(gh).state, 'stopped');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a later record that cannot be read leaves the intake, and an unreadable intake throws', () => {
  const folder = mkdtempSync(join(tmpdir(), 'r4-40-records-'));
  try {
    assert.throws(() => recordsForPublish(folder, 'refine'), /could not read the records/);
    writeFileSync(join(folder, 'intake.json'), JSON.stringify(intakeRecord()));
    assert.deepEqual(Object.keys(recordsForPublish(folder, 'refine')), ['intake']);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
