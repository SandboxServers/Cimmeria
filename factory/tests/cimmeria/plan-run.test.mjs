// R4-39: the planning runner. The model is replaced by a stub that returns a fixed envelope (the same stub as code-run's
// test); the folders are temp folders, the repository is the fixture, and the logins and numbers are invented. No real
// `claude` starts and no GitHub call is made.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { makeRecord, recordSha } from '../../cimmeria/plan/record.mjs';
import { exportStage, handoffDetail, runStage } from '../../cimmeria/plan/stage-run.mjs';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const HASH = '0123456789abcdef';
const RUN = 456;
const ENV = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: String(RUN), PATH: process.env.PATH ?? '' };
const LANE_ON = { ...LANE, plan: { ...LANE.plan, enabled: true } };
const IDS = { issue: 2404, gen: 900, run: RUN, base_sha: SHA, issue_hash: HASH };

const INTAKE_DATA = {
  title: 'Add a status line', body: 'Add a status line to the report.', triage: '', advisors: [], comments: [],
  criteria: [{ id: 'AC1', text: 'The report shows a status line.', origin: 'author', check: 'a test reads the line' }],
};
const RESEARCH_DATA = {
  verdict: 'go', summary: 'Adds a status line.', findings: [{ text: 'The report renders lines.', source: 'fixture/cimmeria/report.txt:1' }],
  files: [{ path: 'fixture/cimmeria/report.txt', why: 'holds the report' }], docs: [], risks: [], questions: [],
};
const REFINE_ANSWER = {
  verdict: 'go', summary: 'Checks the line.', checks: [{ id: 'AC1', check: 'the line shows' }], added: [], out_of_scope: [],
  risk: 'low', questions: [],
};
// The refine record's data is the answer plus the criteria with their checks, which the plan stage reads.
const REFINE_DATA = { ...REFINE_ANSWER, criteria: INTAKE_DATA.criteria };
const PLAN_DATA = {
  verdict: 'go', approach: 'One part.', parts: [{ id: 'WP1', title: 'Add the line', depends_on: [], criteria: ['AC1'], files: ['fixture/cimmeria/report.txt'], steps: ['Add it'], tests: ['npm run test:factory'] }],
  verify: ['Read the report'], docs: [], estimate: { files: 1, lines: 5 }, questions: [],
};
const ANSWER = { research: RESEARCH_DATA, refine: REFINE_ANSWER, plan: PLAN_DATA };
const AGENT = { research: 'issue-researcher', refine: 'criteria-refiner', plan: 'change-planner' };

/** The records of one chain, as the posting steps make them: each `from` names the hash of the record it used. */
function chain({ run = RUN, researchData = RESEARCH_DATA, researchVerdict = 'go' } = {}) {
  const ids = { ...IDS, run };
  const intake = makeRecord({ stage: 'intake', ...ids, from: [], verdict: 'go', data: INTAKE_DATA });
  const research = makeRecord({ stage: 'research', ...ids, from: [{ stage: 'intake', sha: recordSha(intake) }], verdict: researchVerdict, data: researchData });
  const refine = makeRecord({
    stage: 'refine', ...ids, verdict: 'go', data: REFINE_DATA,
    from: [{ stage: 'intake', sha: recordSha(intake) }, { stage: 'research', sha: recordSha(makeRecord({ stage: 'research', ...ids, from: [{ stage: 'intake', sha: recordSha(intake) }], verdict: 'go', data: RESEARCH_DATA })) }],
  });
  return { intake, research, refine };
}

/** A `claude -p` stdout: one result event carrying the structured answer. */
const envelope = (structured, extra = {}) => JSON.stringify([{
  type: 'result', subtype: 'success', is_error: false, duration_ms: 1200, num_turns: 4, usage: { input_tokens: 10 },
  structured_output: structured, result: '', ...extra,
}]);

/** A stub executor: records each call and returns the spawn result after the same envelope check the real launch makes. */
function stubRun(reply) {
  const calls = [];
  const exec = (key, args, opts) => {
    calls.push({ key, args, opts });
    return checkEnvelope(reply, { allowDenials: opts.allowDenials });
  };
  return { calls, exec };
}

/** Runs `body` with `exec` as the model executor, then puts the test executor back. */
function withExecutor(exec, body) {
  const prev = setModelExecutor(exec);
  try {
    return body();
  } finally {
    setModelExecutor(prev);
  }
}

/** Runs `body` with a fresh output folder and a fresh folder for the records, then removes both. */
function withScratch(body) {
  const dir = mkdtempSync(join(tmpdir(), 'r4-39-'));
  try {
    return body({ dir, out: join(dir, 'out'), workspace: join(dir, 'work') });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const argAfter = (args, flag) => args[args.indexOf(flag) + 1];

test('each stage passes its agent, model, turns and schema, and writes both files with the input hashes', () => {
  for (const stage of ['research', 'refine', 'plan']) {
    withScratch(({ out, workspace }) => {
      const records = chain();
      const reads = { research: ['intake'], refine: ['intake', 'research'], plan: ['intake', 'research', 'refine'] }[stage];
      const picked = Object.fromEntries(reads.map((name) => [name, records[name]]));
      const fake = stubRun({ status: 0, stdout: envelope(ANSWER[stage]), stderr: '' });
      const got = withExecutor(fake.exec, () => runStage({ stage, records: picked, out, env: ENV, lane: LANE_ON, workspace }));
      assert.equal(got.state, 'done', `${stage}: state`);
      assert.equal(fake.calls.length, 1, `${stage}: one model call`);
      const { args, opts } = fake.calls[0];
      assert.equal(argAfter(args, '--agent'), `cimmeria-factory:${AGENT[stage]}`, `${stage}: agent`);
      assert.equal(argAfter(args, '--model'), LANE.plan.stages[stage].model, `${stage}: model`);
      assert.equal(argAfter(args, '--max-turns'), String(LANE.plan.stages[stage].maxTurns), `${stage}: turns`);
      assert.deepEqual(JSON.parse(argAfter(args, '--json-schema')), JSON.parse(readFileSync(new URL(`../../cimmeria/plan/schemas/${stage}.json`, import.meta.url), 'utf8')), `${stage}: schema`);
      assert.equal(opts.cwd, workspace, `${stage}: runs in the workspace`);
      assert.deepEqual(readJson(join(out, `${stage}.model.json`)), ANSWER[stage], `${stage}: model file`);
      const run = readJson(join(out, 'run.json'));
      assert.equal(run.role, stage);
      assert.deepEqual(run.inputs, reads.map((name) => ({ stage: name, sha: recordSha(records[name]) })), `${stage}: input hashes`);
    });
  }
});

test('a record from another run, a changed data field, a missing one, an extra one and a stop verdict give BAD_HANDOFF', () => {
  const cases = [
    { name: 'another run', stage: 'research', detail: 'record.run is not this run', pick: () => ({ intake: chain({ run: RUN + 1 }).intake }) },
    { name: 'a changed data field', stage: 'plan', detail: 'the refine record\'s hash for research does not match', pick: () => {
      const good = chain();
      const changed = chain({ researchData: { ...RESEARCH_DATA, summary: 'Changed.' } }).research;
      return { intake: good.intake, research: changed, refine: good.refine };
    } },
    { name: 'a missing record', stage: 'plan', detail: 'the records are not the ones the stage reads', pick: () => { const c = chain(); return { intake: c.intake, research: c.research }; } },
    { name: 'an extra record', stage: 'research', detail: 'the records are not the ones the stage reads', pick: () => { const c = chain(); return { intake: c.intake, research: c.research, refine: c.refine }; } },
    { name: 'a stop verdict', stage: 'refine', detail: "the research record's verdict is not go", pick: () => {
      const c = chain({ researchVerdict: 'stop' });
      return { intake: c.intake, research: c.research };
    } },
    { name: 'another issue text', stage: 'refine', detail: "record.issue_hash is not the intake's", pick: () => {
      const { intake } = chain();
      return { intake, research: makeRecord({ stage: 'research', ...IDS, issue_hash: 'fedcba9876543210', from: [{ stage: 'intake', sha: recordSha(intake) }], verdict: 'go', data: RESEARCH_DATA }) };
    } },
  ];
  for (const c of cases) {
    withScratch(({ out, workspace }) => {
      const fake = stubRun({ status: 0, stdout: envelope(ANSWER[c.stage]), stderr: '' });
      const got = withExecutor(fake.exec, () => runStage({ stage: c.stage, records: c.pick(), out, env: ENV, lane: LANE_ON, workspace }));
      assert.equal(got.state, 'stop', `${c.name}: state`);
      assert.equal(got.code, 'BAD_HANDOFF', `${c.name}: code`);
      assert.equal(got.detail, c.detail, `${c.name}: detail`);
      assert.equal(fake.calls.length, 0, `${c.name}: no process started`);
    });
  }
});

test('a permission denial is recorded and the run is still good; a bad answer is BAD_RESULT with no model file', () => {
  withScratch(({ out, workspace }) => {
    const denial = { tool_name: 'Bash', tool_use_id: 'toolu_invented', tool_input: { command: 'invented' } };
    const fake = stubRun({ status: 0, stdout: envelope(RESEARCH_DATA, { permission_denials: [denial] }), stderr: '' });
    const got = withExecutor(fake.exec, () => runStage({ stage: 'research', records: { intake: chain().intake }, out, env: ENV, lane: LANE_ON, workspace }));
    assert.equal(got.state, 'done');
    assert.equal(readJson(join(out, 'run.json')).denials.count, 1);
  });
  withScratch(({ out, workspace }) => {
    const fake = stubRun({ status: 0, stdout: envelope({ verdict: 'go' }), stderr: '' });
    const got = withExecutor(fake.exec, () => runStage({ stage: 'research', records: { intake: chain().intake }, out, env: ENV, lane: LANE_ON, workspace }));
    assert.equal(got.state, 'stop');
    assert.equal(got.code, 'BAD_RESULT');
    assert.equal(existsSync(join(out, 'research.model.json')), false, 'no model file');
  });
});

test('a made-up token shape in the model file is refused by export, and nothing is copied', () => {
  withScratch(({ dir }) => {
    const from = join(dir, 'from');
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, 'run.json'), JSON.stringify({ role: 'research', state: 'done', code: null, inputs: [] }));
    writeFileSync(join(from, 'research.model.json'), JSON.stringify({ ...RESEARCH_DATA, summary: `ghp_${'A'.repeat(36)}` }));
    const to = join(dir, 'to');
    const got = exportStage({ stage: 'research', from, to });
    assert.deepEqual(got, { state: 'stop', code: 'BAD_HANDOFF' });
    assert.deepEqual(readdirSync(to), ['stop.json'], 'only the stop file is written');
  });
});

test('an export whose run.json carries a build-only code gives MODEL_FAILED', () => {
  withScratch(({ dir }) => {
    const from = join(dir, 'from');
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, 'run.json'), JSON.stringify({ role: 'research', state: 'stop', code: 'MODEL_BLOCKED', inputs: [] }));
    const got = exportStage({ stage: 'research', from, to: join(dir, 'to') });
    assert.deepEqual(got, { state: 'stop', code: 'MODEL_FAILED' });
  });
});

test('an export with no run.json gives MODEL_FAILED and a stop file', () => {
  withScratch(({ dir }) => {
    const from = join(dir, 'from');
    mkdirSync(from, { recursive: true });
    const to = join(dir, 'to');
    const got = exportStage({ stage: 'research', from, to });
    assert.deepEqual(got, { state: 'stop', code: 'MODEL_FAILED' });
    assert.equal(readJson(join(to, 'stop.json')).code, 'MODEL_FAILED');
  });
});

test('the export CLI writes state and code to GITHUB_OUTPUT and both files to the handoff', () => {
  withScratch(({ dir }) => {
    const from = join(dir, 'from');
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, 'run.json'), JSON.stringify({ role: 'research', state: 'done', code: null, inputs: [] }));
    writeFileSync(join(from, 'research.model.json'), JSON.stringify(RESEARCH_DATA));
    const to = join(dir, 'to');
    const file = join(dir, 'github-output');
    const cli = fileURLToPath(new URL('../../cimmeria/plan/stage-run.mjs', import.meta.url));
    const r = spawnSync(process.execPath, [cli, 'export', 'research', '--from', from, '--to', to], { env: { ...process.env, GITHUB_OUTPUT: file }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(file, 'utf8'), 'state=done\ncode=\n');
    assert.deepEqual(readdirSync(to).sort(), ['research.model.json', 'run.json']);
  });
});

test('a valid answer in the text alone is refused in every stage, and run.json says so without the text', () => {
  const records = chain();
  const reads = { research: ['intake'], refine: ['intake', 'research'], plan: ['intake', 'research', 'refine'] };
  for (const [stage, names] of Object.entries(reads)) {
    withScratch(({ out, workspace }) => {
      const fake = stubRun({ status: 0, stdout: envelope(null, { result: JSON.stringify(ANSWER[stage]) }), stderr: '' });
      const picked = Object.fromEntries(names.map((name) => [name, records[name]]));
      const got = withExecutor(fake.exec, () => runStage({ stage, records: picked, out, env: ENV, lane: LANE_ON, workspace }));
      assert.equal(got.code, 'MODEL_FAILED', stage);
      assert.deepEqual(readdirSync(out), ['run.json']);
      assert.deepEqual(readJson(join(out, 'run.json')).failure, { kind: 'no_structured_output', exit: 1, api: null, answered: 'json' });
      assert.equal(readFileSync(join(out, 'run.json'), 'utf8').includes('status line'), false);
    });
  }
});

test('the run CLI logs how the run ended, in fixed words and numbers', () => {
  withScratch(({ dir, out }) => {
    const { GH_TOKEN, GITHUB_TOKEN, ...env } = process.env;
    const cli = fileURLToPath(new URL('../../cimmeria/plan/stage-run.mjs', import.meta.url));
    // The records folder is empty, so the run stops before any model starts.
    const r = spawnSync(process.execPath, [cli, 'run', 'research', '--records', dir, '--out', out], {
      env: { ...env, GITHUB_OUTPUT: join(dir, 'github-output') }, encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'plan-run research: state=stop code=BAD_HANDOFF failure=- exit=- api=- answered=- turns=- denials=0 denied=-\n');
  });
});

test('handoffDetail accepts the intake alone for research', () => {
  assert.equal(handoffDetail('research', { intake: chain().intake }, ENV), null);
});

test('a lane with planning switched off starts no process', () => {
  withScratch(({ out, workspace }) => {
    const fake = stubRun({ status: 0, stdout: envelope(RESEARCH_DATA), stderr: '' });
    const off = { ...LANE, plan: { ...LANE.plan, enabled: false } };
    const got = withExecutor(fake.exec, () => runStage({ stage: 'research', records: { intake: chain().intake }, out, env: ENV, lane: off, workspace }));
    assert.equal(got.state, 'stop');
    assert.equal(got.code, 'LANE_DISABLED');
    assert.equal(fake.calls.length, 0);
  });
});

test('a GitHub token in the environment refuses to start', () => {
  withScratch(({ out }) => {
    assert.throws(() => runStage({ stage: 'research', records: {}, out, env: { ...ENV, GH_TOKEN: 'invented-value' }, lane: LANE_ON }), TypeError);
  });
});
