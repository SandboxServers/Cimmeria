// The database of the coder's shell (R4-54). The pinned CLI removes a DATABASE_URL that holds a password from every
// command of the model, so no factory address may hold one. The `database` probe proves a live-DB test runs from that
// shell. Offline: the model, cargo and psql are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { databasePrompt, databaseProbe, judgeDatabase } from '../../cimmeria/code/probe.mjs';
import { REASONS, databaseAnswerOf, databaseReason, fieldsText, reportText } from '../../cimmeria/code/probe-report.mjs';

const ENV = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', PATH: process.env.PATH ?? '' };
const PLANTED = 'planted-secret-text';
const RESULT = {
  status: 'ready', title: 'Probe', body_markdown: 'Done.', tests_run: [], remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const SCRIPT = file('../../cimmeria/code/database-check.sh');
const WORKFLOWS = file('../../../.github/workflows/');

/** A `claude -p` stdout with one result event. */
const envelope = (extra = {}) => JSON.stringify([{
  type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 2, usage: { input_tokens: 1 },
  structured_output: RESULT, result: '', ...extra,
}]);

/** Runs the database probe with a fake model that writes `answer` (or nothing) and replies `reply`. */
function databaseWith(answer, reply = { stdout: envelope() }, before = null) {
  const out = mkdtempSync(join(tmpdir(), 'r4-54-'));
  if (before !== null) writeFileSync(join(out, 'database.txt'), before);
  let calls = 0;
  const prev = setModelExecutor((key, args, opts) => {
    calls += 1;
    if (answer !== null) writeFileSync(join(out, 'database.txt'), answer);
    return checkEnvelope({ status: 0, signal: null, stderr: '', ...reply }, { allowDenials: opts.allowDenials });
  });
  try {
    const verdict = databaseProbe({ workspace: out, out, env: ENV });
    return { verdict, calls, log: reportText('database', verdict.pass, [['why', verdict]]) };
  } finally {
    setModelExecutor(prev);
    rmSync(out, { recursive: true, force: true });
  }
}

test('no factory workflow gives a job a database address with a password, and every Postgres there needs none', () => {
  let addresses = 0;
  let services = 0;
  for (const name of readdirSync(WORKFLOWS).filter((n) => /^factory.*\.ya?ml$/.test(n))) {
    const text = readFileSync(join(WORKFLOWS, name), 'utf8');
    for (const [, address] of text.matchAll(/(?:DATABASE_URL|database-url): *(\S+)/g)) {
      addresses += 1;
      assert.match(address, /^postgres:\/\/[a-z]+@localhost:5432\/sgw$/, `${name}: ${address}`);
    }
    assert.doesNotMatch(text, /POSTGRES_PASSWORD|PGPASSWORD/, name);
    const images = text.match(/image: postgres:/g)?.length ?? 0;
    assert.equal(text.match(/^ {10}POSTGRES_HOST_AUTH_METHOD: trust$/gm)?.length ?? 0, images, `${name}: every Postgres trusts local connections`);
    services += images;
  }
  assert.ok(addresses >= 12 && services >= 7, `the guard saw ${addresses} addresses and ${services} services`);
});

test('the database job has the settings of the coder job', () => {
  const block = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));
  const probe = block(readFileSync(join(WORKFLOWS, 'factory-code-probe.yml'), 'utf8'), '\n  database:\n', '\n  build:\n');
  const round = readFileSync(join(WORKFLOWS, 'factory-code-round.yml'), 'utf8');
  assert.match(probe, /^ {6}DATABASE_URL: postgres:\/\/probe@localhost:5432\/sgw$/m);
  for (const key of ['WORKSPACE_EXCLUDES', 'CARGO_INCREMENTAL', 'CARGO_PROFILE_DEV_DEBUG', 'CARGO_PROFILE_TEST_DEBUG']) {
    const line = round.match(new RegExp(`^ {6}${key}: .*$`, 'm'))?.[0];
    assert.ok(line && probe.includes(`\n${line}\n`), key);
  }
  assert.match(probe, /--preserve-env=\S*\bDATABASE_URL\b/);
});

test('the check names a real live-DB test, and the prompt runs the check from the control copy', () => {
  const name = readFileSync(SCRIPT, 'utf8').match(/^name=(live_db_[a-z0-9_]+)$/m)?.[1];
  assert.ok(name && readFileSync(file('../../../crates/names/src/namebook_live_db_tests.rs'), 'utf8').includes(`fn ${name}(`));
  const prompt = databasePrompt('/tmp/work', '/tmp/out');
  assert.match(prompt, /^bash '[^'\n]*database-check\.sh' '\/tmp\/work' '[^'\n]*database\.txt'$/m);
  assert.doesNotMatch(prompt, /DATABASE_URL|postgres:/);
});

test('the judge passes only one exact line', () => {
  assert.equal(judgeDatabase('db=passed\n').pass, true);
  for (const text of ['', undefined, 'db=not_passed', 'db=no_address', 'db=passed\ndb=not_passed', 'db=passed\ndb=passed', 'passed', 'db=passed now']) {
    assert.equal(judgeDatabase(text).pass, false, String(text));
  }
  assert.deepEqual(databaseAnswerOf(`db=${PLANTED}`), { answer: 'malformed', db: null });
});

test('the probe makes one model turn, passes on the script\'s line only, and names why it failed', () => {
  const good = databaseWith('db=passed\n');
  assert.equal(good.calls, 1);
  assert.equal(good.verdict.pass, true);
  assert.match(good.log, /^database: pass\ndatabase: why: reason=passed .* answer=ok db=passed /);
  assert.equal(databaseWith('db=no_address\n').verdict.reason, 'db_no_address');
  assert.equal(databaseWith('db=no_clone\n').verdict.reason, 'db_no_clone');
  assert.equal(databaseWith('db=build_failed\n').verdict.reason, 'db_build_failed');
  assert.equal(databaseWith('db=not_passed\n').verdict.reason, 'db_not_passed');
  assert.equal(databaseWith(`${PLANTED}\n`).verdict.reason, 'answer_malformed');
  const refused = databaseWith(null, { stdout: envelope({ permission_denials: [{ tool_name: 'Bash', tool_input: { command: PLANTED } }] }) });
  assert.equal(refused.verdict.reason, 'command_refused');
  assert.equal(refused.log.includes(PLANTED), false);
});

test('an old answer and a stopped turn never pass', () => {
  assert.equal(databaseWith(null, undefined, 'db=passed\n').verdict.pass, false);
  const stopped = databaseWith('db=passed\n', { status: 1, stdout: '' }).verdict;
  assert.equal(stopped.pass, false);
  assert.equal(stopped.reason, 'turn_failed');
});

test('every database reason is on the list, and the field prints listed words only', () => {
  for (const db of ['no_address', 'no_clone', 'build_failed', 'not_passed']) assert.ok(REASONS.includes(databaseReason({ pass: false, db })), db);
  assert.equal(fieldsText({ db: PLANTED }), 'db=other');
});

test('the check says passed only when the database was copied and one test passed', { skip: process.platform !== 'linux' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-54-sh-'));
  const to = join(dir, 'answer.txt');
  mkdirSync(join(dir, 'tools'));
  const run = (lines, code, env = { DATABASE_URL: `postgres://${PLANTED}@localhost/sgw` }) => {
    writeFileSync(join(dir, 'tools/test-live-db.sh'), `echo "$DATABASE_URL"\n${lines.map((l) => `echo '${l}'`).join('\n')}\nexit ${code}\n`);
    const r = spawnSync('bash', [SCRIPT, dir, to], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, '');
    return readFileSync(to, 'utf8');
  };
  const cloned = 'test-live-db: cloned sgw into sgw_0..sgw_7 in 3s';
  const one = '     Summary [   0.2s] 1 test run: 1 passed, 12 skipped';
  try {
    assert.equal(run([cloned, one], 0), 'db=passed\n');
    assert.equal(run([cloned, one], 0, {}), 'db=no_address\n');
    assert.equal(run([cloned, one], 0, { DATABASE_URL: '' }), 'db=no_address\n');
    assert.equal(run([one], 0), 'db=no_clone\n', 'a test that passes without a copied database proves nothing');
    assert.equal(run([cloned], 101), 'db=build_failed\n');
    assert.equal(run([cloned, one], 100), 'db=not_passed\n');
    assert.equal(run([cloned, '     Summary [   0.2s] 11 tests run: 11 passed'], 0), 'db=not_passed\n');
    assert.equal(run([cloned, '     Summary [   0.0s] 0 tests run: 0 passed'], 0), 'db=not_passed\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the check passes through the real test-live-db.sh with a made-up psql and cargo', { skip: process.platform !== 'linux' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-54-real-'));
  const stub = (name, text) => {
    writeFileSync(join(dir, name), `#!/usr/bin/env bash\n${text}\n`);
    chmodSync(join(dir, name), 0o755);
  };
  try {
    stub('psql', 'exit 0');
    stub('cargo', `echo "$*" > '${dir}/args.txt'; echo 'Summary [ 0.2s] 1 test run: 1 passed, 12 skipped' >&2`);
    const env = { PATH: `${dir}:${process.env.PATH}`, DATABASE_URL: 'postgres://probe@localhost:5432/sgw' };
    const r = spawnSync('bash', [SCRIPT, file('../../../'), join(dir, 'answer.txt')], { env, encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.equal(readFileSync(join(dir, 'answer.txt'), 'utf8'), 'db=passed\n');
    assert.match(readFileSync(join(dir, 'args.txt'), 'utf8'), /^nextest run --profile=ci-live-db -p cimmeria-names --lib live_db_\w+\n$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('probe.mjs runs the database probe for `database`; a lane that is off starts no model', () => {
  const out = mkdtempSync(join(tmpdir(), 'r4-54-cli-'));
  try {
    const args = [file('../../cimmeria/code/probe.mjs'), 'database', '--workspace', out, '--out', out];
    const r = spawnSync(process.execPath, args, { env: {}, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^database: fail\ndatabase: why: .* code=LANE_OFF /);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
