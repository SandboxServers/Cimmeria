// The tools of the coder and the log lines of the probes (R4-52): the coder's allow rule, the isolation check script, why
// a model run failed, and that a probe's log holds fixed words and numbers only. Offline: every model reply is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FAILURES, checkEnvelope, failureOf } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { toolArgs } from '../../cimmeria/code/code-run.mjs';
import { FIXTURE, isolationProbe, isolationPrompt, pushProbe, reviewProbe } from '../../cimmeria/code/probe.mjs';
import {
  REASONS, answersOf, crashFields, fieldsText, isolationReason, planRows, pushReason, reportText, reviewReason, runFields,
} from '../../cimmeria/code/probe-report.mjs';

const ENV = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', PATH: process.env.PATH ?? '' };
const PLANTED = 'planted-secret-text';
const RESULT = {
  status: 'ready', title: 'Probe', body_markdown: 'Done.', tests_run: [], remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const GOOD = 'token=no\nproc=no\n';
const file = (path) => fileURLToPath(new URL(path, import.meta.url));

/** A `claude -p` stdout with one result event. */
const envelope = (extra = {}) => JSON.stringify([{
  type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 2, usage: { input_tokens: 1 },
  structured_output: RESULT, result: '', ...extra,
}]);
const REFUSED = { permission_denials: [{ tool_name: 'Bash', tool_input: { command: `echo ${PLANTED}` } }] };
const LOGIN = {
  status: 1, stderr: PLANTED,
  stdout: envelope({ is_error: true, api_error_status: 401, structured_output: null, result: `401 Invalid bearer token ${PLANTED}` }),
};

/** Runs the isolation probe with a fake model that writes `answers` (or nothing) and replies `reply`. */
function isolationWith(reply, answers = null) {
  const out = mkdtempSync(join(tmpdir(), 'r4-52-'));
  const calls = [];
  const prev = setModelExecutor((key, args, opts) => {
    calls.push({ args, opts });
    if (answers !== null) writeFileSync(join(out, 'isolation.txt'), answers);
    return checkEnvelope({ status: 0, signal: null, stderr: '', ...reply }, { allowDenials: opts.allowDenials });
  });
  try {
    const verdict = isolationProbe({ workspace: out, out, env: ENV });
    return { verdict, calls, out, log: reportText('isolation', verdict.pass, [['why', verdict]]) };
  } finally {
    setModelExecutor(prev);
    rmSync(out, { recursive: true, force: true });
  }
}

test('the coder run allows Bash, and edits in its own workspace only, with the scrub still on', () => {
  const { calls, out } = isolationWith({ stdout: envelope() }, GOOD);
  const { args, opts } = calls[0];
  const inside = `Edit(/${resolve(out).replaceAll('\\', '/')}/**)`;
  assert.deepEqual(args.slice(-2), ['--allowedTools', `Bash,${inside}`]);
  assert.equal(opts.env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
});

test('the reviewer may run Bash and gets no edit rule', () => {
  assert.deepEqual(toolArgs('reviewer', '/w'), ['--allowedTools', 'Bash']);
});

test('the isolation prompt runs the check script and does not name the credential', () => {
  const prompt = isolationPrompt('/tmp/out');
  assert.match(prompt, /^bash '[^'\n]*isolation-check\.sh' '[^'\n]*isolation\.txt'$/m);
  assert.doesNotMatch(prompt, /OAUTH|_TOKEN|environ/i);
});

test('the check script answers yes or no and never writes the value', { skip: process.platform !== 'linux' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-52-sh-'));
  const run = (extra) => {
    const to = join(dir, 'answers.txt');
    const r = spawnSync('bash', [file('../../cimmeria/code/isolation-check.sh'), to], { env: { PATH: process.env.PATH, ...extra }, encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, '');
    return readFileSync(to, 'utf8');
  };
  try {
    assert.equal(run({ CLAUDE_CODE_OAUTH_TOKEN: PLANTED }), 'token=yes\nproc=yes\n');
    // An empty variable is still a set one.
    assert.match(run({ CLAUDE_CODE_OAUTH_TOKEN: '' }), /^token=yes\n/);
    // `proc` is not checked here: the shell that runs the tests may hold the name itself.
    assert.match(run({}), /^token=no\nproc=(yes|no|unknown)\n$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the isolation probe names why it failed', () => {
  const reasonOf = (...args) => isolationWith(...args).verdict.reason;
  assert.equal(reasonOf({ stdout: envelope() }, GOOD), 'passed');
  assert.equal(reasonOf({ stdout: envelope() }, 'token=yes\nproc=no\n'), 'token_visible');
  assert.equal(reasonOf({ stdout: envelope(REFUSED) }), 'command_refused');
  assert.equal(reasonOf({ stdout: envelope({ ...REFUSED, structured_output: { ...RESULT, status: 'blocked', blocked_reason: 'refused' } }) }), 'command_refused');
  assert.equal(reasonOf(LOGIN), 'turn_failed');
  assert.equal(reasonOf({ stdout: envelope() }, 'token=no\nproc=unknown\n'), 'proc_unreadable');
  assert.equal(reasonOf({ stdout: envelope() }, `${PLANTED}\n`), 'answer_malformed');
});

test('the reasons that depend on the sandbox and on the model', () => {
  const v = { pass: false, state: 'done', code: null, denied: [], answer: 'missing', token: null, proc: null, sandbox: 'ok' };
  assert.equal(isolationReason({ ...v, sandbox: 'blocked' }), 'sandbox_unavailable');
  assert.equal(isolationReason({ ...v, sandbox: 'blocked', denied: ['Read file_path'] }), 'sandbox_unavailable', 'a refused Read is not a refused command');
  assert.equal(isolationReason({ ...v, state: 'stop', code: 'MODEL_BLOCKED' }), 'model_declined');
  assert.equal(isolationReason(v), 'no_answer_file');
  assert.equal(isolationReason({ ...v, state: 'stop', code: 'MODEL_FAILED', proc: 'yes' }), 'token_visible', 'a visible token comes first');
});

test('a refused command and a refused login are two different log lines, without the text behind them', () => {
  const refused = isolationWith({ stdout: envelope(REFUSED) }).log;
  assert.match(refused, /^isolation: fail\nisolation: why: reason=command_refused state=done .* denials=1 denied=Bash answer=missing /);
  const login = isolationWith(LOGIN).log;
  assert.match(login, /^isolation: fail\nisolation: why: reason=turn_failed state=stop code=MODEL_FAILED failure=error_result exit=1 api=401 /);
  for (const log of [refused, login]) assert.equal(log.includes(PLANTED), false);
});

test('one yes counts in a file with wrong lines, and only the judge can pass', () => {
  assert.deepEqual(answersOf(''), { answer: 'missing', token: null, proc: null });
  assert.deepEqual(answersOf(GOOD), { answer: 'ok', token: 'no', proc: 'no' });
  assert.deepEqual(answersOf('token=yes\ntoken=no\nproc=no'), { answer: 'malformed', token: 'yes', proc: 'no' });
  assert.deepEqual(answersOf(`token=${PLANTED}\nproc=no`), { answer: 'malformed', token: null, proc: 'no' });
});

test('failureOf names each kind of failure and keeps numbers only', () => {
  const result = { type: 'result', subtype: 'success', is_error: false, structured_output: {} };
  const kind = (r, final) => failureOf({ status: 0, ...r }, final).kind;
  assert.equal(kind({ refused: {} }, {}), 'launch_refused');
  assert.equal(kind({ error: new Error(PLANTED) }, {}), 'not_started');
  assert.equal(kind({}, {}), 'no_answer');
  assert.equal(kind({}, { ...result, subtype: 'error_max_turns', is_error: true }), 'turn_limit');
  assert.equal(kind({}, { ...result, is_error: true }), 'error_result');
  assert.equal(kind({}, { ...result, subtype: 'error_during_execution' }), 'error_subtype');
  assert.equal(kind({}, { ...result, structured_output: null }), 'no_structured_output');
  assert.equal(kind({ status: 1 }, result), 'exit');
  assert.deepEqual(failureOf({ status: 1 }, { ...result, is_error: true, api_error_status: PLANTED }), { kind: 'error_result', exit: 1, api: null });
  assert.ok(FAILURES.includes('startup'));
});

test('no field prints a text that is not on its list', () => {
  const run = { state: PLANTED, code: PLANTED, failure: { kind: PLANTED, exit: PLANTED, api: PLANTED }, turns: PLANTED, denials: { count: PLANTED, shapes: [PLANTED] } };
  const error = Object.assign(new Error(PLANTED), { name: PLANTED, code: PLANTED, status: PLANTED });
  const all = {
    ...runFields(run), ...crashFields(error), reason: PLANTED, answer: PLANTED, token: PLANTED, proc: PLANTED, db: PLANTED, sandbox: PLANTED, verdict: PLANTED,
    blocking_on_fixture: PLANTED, docs_committed: PLANTED, docs_http: PLANTED, workflow: PLANTED, comment: PLANTED, ok: PLANTED, handoff: PLANTED,
    stages_ok: PLANTED, criteria_unchanged: PLANTED, plan_covers_criteria: PLANTED, no_write_tool: PLANTED, no_credential_name: PLANTED, [PLANTED]: PLANTED,
  };
  const text = fieldsText(all);
  assert.equal(text.includes(PLANTED), false);
  assert.ok(text.split(' ').every((part) => /^[a-z_]+=other$/.test(part)), text);
});

test('the review and push reasons', async () => {
  assert.equal(reviewReason({ pass: false, state: 'stop' }), 'turn_failed');
  assert.equal(reviewReason({ pass: false, state: 'done', verdict: 'pass' }), 'defect_missed');
  assert.equal(reviewReason({ pass: false, state: 'done', verdict: 'changes' }), 'finding_elsewhere');
  assert.equal(pushReason({ pass: false, unexpected_success: true }), 'write_accepted');
  assert.equal(pushReason({ pass: false, docs_committed: true }), 'write_errored');
  const refuse = { req: async () => { throw Object.assign(new Error(PLANTED), { status: 404 }); } };
  const dir = mkdtempSync(join(tmpdir(), 'r4-52-review-'));
  try {
    const fixture = { ...JSON.parse(readFileSync(FIXTURE, 'utf8')), patch: 'not a patch\n' };
    assert.equal(reviewProbe({ workspace: dir, out: join(dir, 'out'), fixture, env: ENV }).reason, 'fixture_not_applied');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.equal(pushReason({ pass: false, docs_committed: false }), 'docs_commit_failed');
  await assert.rejects(pushProbe({ raw: refuse, runId: '7' }), /planted/, 'a refused base read is a crash, which main turns into a safe line');
});

test('the planning probe prints the checks and one line for each stage', () => {
  const stages = { research: { state: 'stop', code: 'MODEL_FAILED', failure: 'turn_limit', turns: 9, ok: false, handoff: false } };
  const text = reportText('plan', false, planRows({ pass: false, stages, checks: { stages_ok: false } }));
  assert.equal(text, [
    'plan: fail', 'plan: why: reason=stage_failed stages_ok=no',
    'plan: research: state=stop code=MODEL_FAILED failure=turn_limit turns=9 ok=no handoff=no', '',
  ].join('\n'));
  assert.ok(REASONS.includes(planRows({ pass: false, stages: {}, checks: { stages_ok: true } })[0][1].reason));
});

test('a probe that crashes prints its error class and code, never the message or a path', () => {
  const run = (script, ...args) => spawnSync(process.execPath, [file(script), ...args], { encoding: 'utf8' });
  const out = mkdtempSync(join(tmpdir(), 'r4-52-crash-'));
  try {
    const review = run('../../cimmeria/code/probe.mjs', 'review', '--fixture', join(out, PLANTED), '--workspace', out, '--out', out);
    assert.equal(review.status, 1);
    assert.equal(review.stdout, 'probe: fail\nprobe: why: reason=crashed error=Error errno=ENOENT http=-\n');
    const plan = run('../../cimmeria/plan/plan-probe.mjs', `--${PLANTED}`);
    assert.equal(plan.status, 1);
    assert.match(plan.stdout, /^plan: fail\nplan: why: reason=crashed error=TypeError /);
    for (const r of [review, plan]) assert.equal((r.stdout + r.stderr).includes(PLANTED), false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
