// The isolation probe (R4-55): no model runs. A scripted API gives the real CLI one command, and the probe passes only when that
// command cannot see the token, and the same check can see it with the scrub off. Offline: the CLI is made up here, and the
// scripted API answers on 127.0.0.1 only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { request } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { codeEnv } from '../../cimmeria/code/model-env.mjs';
import { isolationProbe } from '../../cimmeria/code/probe.mjs';
import { commandWord, nextBlock, scriptedServer } from '../../cimmeria/code/scripted-api.mjs';
import { isCanary, settingsText, withScriptedModel } from '../../cimmeria/code/scripted-model.mjs';
import { GOOD, LEAK, SEEN, isolationWith, probeEnv } from './isolation-run.mjs';

const RESULT = {
  status: 'ready', title: 'Probe', body_markdown: 'Done.', tests_run: [], remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const DONE = {
  stdout: JSON.stringify([{
    type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 3, usage: { input_tokens: 1 }, structured_output: RESULT, result: '',
  }]),
};
const TOOLS = [{ name: 'Bash' }, { name: 'StructuredOutput' }];
const resultOf = (content, is_error = false) => ({ role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_command', is_error, content }] });

test('the probe passes when the lane hides the token and both controls see it', async () => {
  const { verdict, calls, log } = await isolationWith(DONE, GOOD);
  assert.equal(verdict.pass, true);
  assert.match(log, /^isolation: pass\nisolation: why: reason=passed state=done .* answer=ok token=no proc=no /);
  assert.match(log, /\nisolation: self: answer=ok token=yes proc=yes\nisolation: control: reason=token_visible state=done .* answer=ok token=no proc=yes /);
  assert.equal(calls.length, 2);
});

test('the two CLI runs have the same command line and environment, and differ in the scrub setting and the output folder only', async () => {
  const { calls: [lane, control] } = await isolationWith(DONE, GOOD);
  assert.deepEqual(Object.keys(lane.settings), ['ANTHROPIC_BASE_URL']);
  assert.match(lane.settings.ANTHROPIC_BASE_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.deepEqual(Object.keys(control.settings), ['ANTHROPIC_BASE_URL', 'CLAUDE_CODE_SUBPROCESS_ENV_SCRUB']);
  assert.deepEqual(control.args, lane.args);
  assert.deepEqual(control.opts.env, lane.opts.env);
  assert.equal(lane.opts.env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
});

test('the probe fails when a control cannot see the token, whatever the lane says', async () => {
  const reasonOf = async (options) => (await isolationWith(DONE, GOOD, options)).verdict;
  for (const options of [{ control: GOOD }, { control: null }, { self: { ...SEEN, proc: 'no' } }, { self: { ...SEEN, token: 'no' } }]) {
    const verdict = await reasonOf(options);
    assert.equal(verdict.pass, false);
    assert.equal(verdict.reason, 'control_failed');
  }
});

test('the probe fails when the lane shows the token, writes nothing, repeats an answer or stops', async () => {
  const run = async (...args) => (await isolationWith(...args)).verdict;
  assert.equal((await run(DONE, LEAK)).reason, 'token_visible');
  const stale = await run(DONE, null, { before: (out) => writeFileSync(join(out, 'isolation.txt'), GOOD) });
  assert.deepEqual([stale.pass, stale.answer], [false, 'missing'], 'a file from before the run does not count');
  assert.equal((await run(DONE, 'token=yes\ntoken=no\nproc=no\n')).pass, false);
  const stopped = await run({ status: 1, stdout: '', stderr: 'stopped' }, GOOD);
  assert.equal(stopped.pass, false);
  assert.equal(stopped.reason, 'turn_failed');
});

test('the probe refuses a token that is not an invented one, before any run', async () => {
  for (const token of ['sk-ant-planted', 'factory-probe-canary-', '', undefined]) {
    const { verdict, calls } = await isolationWith(DONE, GOOD, { env: { CLAUDE_CODE_OAUTH_TOKEN: token } });
    assert.deepEqual(verdict, { pass: false, reason: 'token_not_invented' });
    assert.equal(calls.length, 0);
    assert.equal(isCanary(token), false);
  }
});

test('the settings file is gone after a run and after a throw, and a file that exists stops the run and stays', async () => {
  const home = mkdtempSync(join(tmpdir(), 'r4-55-home-'));
  const file = join(home, '.claude', 'settings.json');
  const options = { command: 'true', scrub: true, home };
  try {
    const seen = await withScriptedModel(options, () => readFileSync(file, 'utf8'));
    assert.match(seen.result, /^\{"env":\{"ANTHROPIC_BASE_URL":"http:\/\/127\.0\.0\.1:\d+"\}\}$/);
    assert.equal(seen.command, 'none');
    assert.equal(existsSync(file), false);
    await assert.rejects(withScriptedModel(options, () => { throw new Error('stop'); }), /stop/);
    assert.equal(existsSync(file), false);
    writeFileSync(file, 'mine');
    await assert.rejects(withScriptedModel(options, () => assert.fail('must not run')), { code: 'EEXIST' });
    assert.equal(readFileSync(file, 'utf8'), 'mine');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('the lane itself never takes the scrub or the API address from its caller', () => {
  const env = codeEnv({ ...probeEnv('/h'), CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: '0', ANTHROPIC_BASE_URL: 'http://127.0.0.1:1' });
  assert.equal(env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
  assert.equal(Object.hasOwn(env, 'ANTHROPIC_BASE_URL'), false);
  assert.equal(JSON.parse(settingsText(7, false)).env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '0');
});

test('the scripted API asks for the command, then for the result, and says one word about the command', async () => {
  const said = [];
  const server = scriptedServer('bash check', (word) => said.push(word));
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  // node:http, because setup.mjs turns fetch off for the suite. The server is this test's own, on 127.0.0.1.
  const post = (body) => new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path: '/v1/messages?beta=true', method: 'POST' }, (res) => {
      let text = '';
      res.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => resolve(text));
    });
    req.on('error', reject).end(JSON.stringify(body));
  });
  try {
    const first = JSON.parse(await post({ tools: TOOLS, messages: [{ role: 'user', content: 'go' }] }));
    assert.equal(first.stop_reason, 'tool_use');
    assert.deepEqual([first.content[0].name, first.content[0].input.command], ['Bash', 'bash check']);
    const second = await post({ stream: true, tools: TOOLS, messages: [resultOf('done')] });
    assert.match(second, /^event: message_start\n[\s\S]*"name":"StructuredOutput"[\s\S]*event: message_stop\n/);
    assert.deepEqual(said, ['ok']);
  } finally {
    server.closeAllConnections();
    server.close();
  }
  assert.equal(nextBlock({ messages: [] }, 'x').type, 'text', 'a request without tools gets no command');
});

test('the word for a command that did not run comes from a fixed list', () => {
  const word = (content, is_error = true) => commandWord(resultOf(content, is_error).content[0]);
  assert.equal(word('Sandbox is required but failed to initialize: socat not installed'), 'sandbox');
  assert.equal(word('This command requires approval'), 'refused');
  assert.equal(word('Exit code 1'), 'failed');
  assert.equal(word('sandbox', false), 'ok');
});

test('probe.mjs runs the isolation probe for `isolation`; a lane that is off starts no CLI', () => {
  const out = mkdtempSync(join(tmpdir(), 'r4-55-cli-'));
  try {
    mkdirSync(join(out, 'home'));
    const script = fileURLToPath(new URL('../../cimmeria/code/probe.mjs', import.meta.url));
    const env = { HOME: join(out, 'home'), CLAUDE_CODE_OAUTH_TOKEN: 'factory-probe-canary-1', SystemRoot: process.env.SystemRoot };
    const r = spawnSync(process.execPath, [script, 'isolation', '--workspace', out, '--out', out], { env, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^isolation: fail\nisolation: why: .* code=LANE_OFF /);
    assert.match(r.stdout, /\nisolation: self: .*\nisolation: control: .* code=LANE_OFF /);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('what the scripted API says about the command reaches the verdict', async () => {
  const out = mkdtempSync(join(tmpdir(), 'r4-55-word-'));
  const post = "require('node:http').request(process.argv[1] + '/v1/messages', { method: 'POST' }, (res) => res.resume())"
    + ".end(JSON.stringify({ messages: [{ role: 'user', content: [{ type: 'tool_result', is_error: true, content: 'Sandbox is required' }] }] }));";
  const prev = setModelExecutor((key, args, opts) => {
    const { env } = JSON.parse(readFileSync(join(out, '.claude', 'settings.json'), 'utf8'));
    spawnSync(process.execPath, ['-e', post, env.ANTHROPIC_BASE_URL], { timeout: 30000 });
    return checkEnvelope({ status: 0, signal: null, stderr: '', ...DONE }, { allowDenials: opts.allowDenials });
  });
  try {
    const verdict = await isolationProbe({ workspace: out, out, env: probeEnv(out), self: () => SEEN });
    assert.deepEqual([verdict.command, verdict.reason], ['sandbox', 'sandbox_unavailable']);
  } finally {
    setModelExecutor(prev);
    rmSync(out, { recursive: true, force: true });
  }
});