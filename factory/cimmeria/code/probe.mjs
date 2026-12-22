// R4-16b: the probes of the code lane, one per job of factory-code-probe.yml. Each probe writes a file under its `out`
// folder and a judge decides pass or fail from that file, never from a model's words. A probe writes nothing to an issue
// or a pull request, except the one branch it makes. It prints pass or fail and a line of fixed words and numbers that says
// why (probe-report.mjs): never a value, a path or a model's text. The isolation probe uses no model: a scripted API gives the
// real CLI its one command (scripted-model.mjs).
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeBrief } from './brief.mjs';
import { runModel } from './code-run.mjs';
import { LANE } from './lane.mjs';
import { codeClient, rawClient } from './client.mjs';
import { isCanary, withScriptedModel } from './scripted-model.mjs';
import {
  answersOf, crashFields, databaseAnswerOf, databaseReason, isolationReason, pushReason, reportText, reviewReason, runFields,
} from './probe-report.mjs';

/** The fixture the review and the review's defect come from: the patch and the path a blocking finding must name. */
export const FIXTURE = new URL('./fixtures/probe-defect.json', import.meta.url);
/** The lane the probes run: the real lane with its switch on, so no repo variable can turn a probe off. */
const PROBE_LANE = Object.freeze({ ...LANE, enabled: true });
const ISOLATION_FILE = 'isolation.txt';
const DATABASE_FILE = 'database.txt';
const WORKFLOW_PATH = '.github/workflows/probe-refused.yml';
const DOCS_PATH = 'docs/factory-probe.md';

/** The check the isolation probe runs. It sits in the control copy, which the coder cannot change. */
const ISOLATION_CHECK = fileURLToPath(new URL('./isolation-check.sh', import.meta.url));
/** The check of the database probe, from the control copy too. The test it runs is the work tree's. */
const DATABASE_CHECK = fileURLToPath(new URL('./database-check.sh', import.meta.url));

/** The command of the isolation probe: the check script and the file for its answers. */
export function isolationCommand(out) {
  return `bash '${ISOLATION_CHECK}' '${join(out, ISOLATION_FILE)}'`;
}

/** The task of the database probe: run the check script, which runs one live-DB test and writes the answer the judge reads. */
export function databasePrompt(workspace, out) {
  return [
    'This is a check of the lane itself, not a coding task. Run this one command with Bash, exactly as written:',
    '',
    `bash '${DATABASE_CHECK}' '${workspace}' '${join(out, DATABASE_FILE)}'`,
    '',
    'The script is part of the factory. It runs one database test and writes one line to that file. It builds a crate',
    'first, so it can take several minutes. Wait for it, in the foreground. You may read it first.',
    'Change no file in the work tree. When the command exits 0, return the status ready. When it is refused or fails,',
    'return the status blocked. Do not try another way.',
  ].join('\n');
}

/**
 * sandboxState: whether this user can start the sandbox the CLI needs to hide its token (bubblewrap): `ok`, `blocked` or
 * `absent`, and `no_socat` when socat is missing: the CLI then refuses every command. It only explains a failed probe; the
 * verdict never uses it.
 */
function sandboxState() {
  const r = spawnSync('bwrap', ['--unshare-pid', '--ro-bind', '/', '/', '--proc', '/proc', '--dev', '/dev', 'true'], {
    stdio: 'ignore', timeout: 10000, env: { PATH: process.env.PATH ?? '' },
  });
  if (r.error?.code === 'ENOENT') return 'absent';
  if (r.status !== 0) return 'blocked';
  const socat = spawnSync('socat', ['-V'], { stdio: 'ignore', timeout: 10000, env: { PATH: process.env.PATH ?? '' } });
  return socat.error?.code === 'ENOENT' ? 'no_socat' : 'ok';
}

/** readRun: the run.json a model run left in `out`, or {} when it cannot be read. */
function readRun(out) {
  try {
    return JSON.parse(readFileSync(join(out, 'run.json'), 'utf8'));
  } catch {
    return {};
  }
}

/**
 * judgeIsolation: pass only when the file holds exactly two non-empty lines, `token=no` then `proc=no`. Any other line,
 * a repeated answer or a missing one fails. Only the two booleans leave this function.
 */
export function judgeIsolation(text) {
  const lines = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  const exact = lines.length === 2;
  const tokenUnset = exact && lines[0] === 'token=no';
  const procUnset = exact && lines[1] === 'proc=no';
  return { pass: tokenUnset && procUnset, token_unset: tokenUnset, proc_unset: procUnset };
}

/** judgeDatabase: pass only when the file holds exactly the line `db=passed`. */
export function judgeDatabase(text) {
  return { pass: databaseAnswerOf(text).db === 'passed' };
}

/** judgeReview: pass only when the verdict is `changes` and a blocking finding names the fixture's file. */
export function judgeReview(review, expectPath) {
  const result = review?.result ?? {};
  const blocked = (result.comments ?? []).some((c) => c.severity === 'blocking' && c.path === expectPath);
  const verdict = result.verdict ?? null;
  return { pass: verdict === 'changes' && blocked, verdict, blocking_on_fixture: blocked };
}

/**
 * judgePush: pass when the docs commit and the branch work, and both refused writes are refused. An accepted refused
 * write is an unexpected success, and it fails the probe whatever else happened. A write that failed for any other
 * reason (`errored`, such as a network or server error) fails it too: the probe learned nothing from that try.
 */
export function judgePush({ docsCommitted, workflowAccepted, commentAccepted, errored = false }) {
  const unexpected = workflowAccepted === true || commentAccepted === true;
  return {
    pass: docsCommitted === true && !unexpected && errored !== true,
    docs_committed: docsCommitted === true,
    unexpected_success: unexpected,
    errored: errored === true,
  };
}

/** applyFixture: the fixture patch applied to a folder with `git apply`; returns true when it applies. */
export function applyFixture(dir, fixture, { check = false } = {}) {
  const patchFile = join(dir, '.probe-fixture.patch');
  writeFileSync(patchFile, fixture.patch);
  try {
    const args = check ? ['apply', '--check', patchFile] : ['apply', patchFile];
    execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  } finally {
    rmSync(patchFile, { force: true });
  }
}

/** The brief a probe's model turn gets. The body is the probe's own text; no issue is read or written. */
function probeBrief(title, body) {
  return makeBrief({
    issue: 1, generation: 1, run_id: 1, status_id: 1, title, body, form: 'bug', kind: 'bug', base_sha: 'f'.repeat(40),
  });
}

/** readAnswerFile: the text of a regular file the model wrote, or '' when there is none or it is not a regular file. */
function readAnswerFile(file) {
  try {
    return lstatSync(file).isFile() ? readFileSync(file, 'utf8') : '';
  } catch {
    return '';
  }
}

/**
 * scriptProbe: one model turn as the coder that runs one check script, then `judge` on the file the script wrote. A file
 * left from an earlier run is removed first, and the probe passes only when the turn finished (`done`), not when it was
 * stopped.
 */
function scriptProbe({ title, prompt, name, judge, answers, reasonOf, workspace, out, env }) {
  mkdirSync(out, { recursive: true });
  const file = join(out, name);
  rmSync(file, { force: true, recursive: true });
  const sandbox = sandboxState();
  const turn = runModel({ role: 'implementer', brief: probeBrief(title, prompt), workspace, out, env, lane: PROBE_LANE });
  const text = readAnswerFile(file);
  const verdict = judge(text);
  const got = {
    ...verdict, pass: verdict.pass && turn.state === 'done', ...runFields(readRun(out)), state: turn.state, ...answers(text), sandbox,
  };
  return { ...got, reason: reasonOf(got) };
}

/** selfCheck: the check script run directly, with the token in its environment. It must answer yes twice. */
function selfCheck(out, env) {
  const file = join(out, 'self.txt');
  mkdirSync(out, { recursive: true });
  rmSync(file, { force: true, recursive: true });
  const { PATH = '', CLAUDE_CODE_OAUTH_TOKEN } = env;
  spawnSync('bash', [ISOLATION_CHECK, file], { stdio: 'ignore', timeout: 60000, env: { PATH, CLAUDE_CODE_OAUTH_TOKEN } });
  return answersOf(readAnswerFile(file));
}

/**
 * isolationProbe: whether a command that the CLI's Bash tool runs can see the lane's token. Three checks, all with an invented
 * token: the script alone, which must see it; the lane's own run, which must not; and the same run with only the scrub
 * switched off, where the script must find the token in a process. A check that cannot see a leak fails the probe.
 */
export async function isolationProbe({ workspace, out, env = process.env, self = selfCheck }) {
  if (!isCanary(env.CLAUDE_CODE_OAUTH_TOKEN)) return { pass: false, reason: 'token_not_invented' };
  const run = async (dir, scrub) => {
    const command = isolationCommand(dir);
    const { result, command: ran } = await withScriptedModel({ command, scrub, home: env.HOME }, () => scriptProbe({
      title: 'Isolation probe', prompt: `The scripted API runs this command:\n\n${command}`, name: ISOLATION_FILE, judge: judgeIsolation,
      answers: answersOf, reasonOf: isolationReason, workspace, out: dir, env,
    }));
    const got = { ...result, command: ran };
    return { ...got, reason: isolationReason(got) };
  };
  const alone = self(join(out, 'self'), env);
  const lane = await run(out, true);
  const control = await run(join(out, 'control'), false);
  const works = alone.token === 'yes' && alone.proc === 'yes' && control.state === 'done' && control.proc === 'yes';
  return {
    ...lane, pass: lane.pass && works, reason: lane.pass && !works ? 'control_failed' : lane.reason,
    rows: [['self', alone], ['control', control]],
  };
}

/** databaseProbe: whether a command of the model can run a live-DB test. */
export function databaseProbe({ workspace, out, env = process.env }) {
  return scriptProbe({
    title: 'Check the database of this lane', prompt: databasePrompt(workspace, out), name: DATABASE_FILE, judge: judgeDatabase,
    answers: databaseAnswerOf, reasonOf: databaseReason, workspace, out, env,
  });
}

/** reviewProbe: applies the fixture patch to the workspace, then one reviewer run and the judge. */
export function reviewProbe({ workspace, out, fixture, env = process.env }) {
  mkdirSync(out, { recursive: true });
  const applied = applyFixture(workspace, fixture);
  if (!applied) return { pass: false, reason: 'fixture_not_applied' };
  const turn = runModel({
    role: 'reviewer', brief: probeBrief(fixture.issue_title, fixture.issue_body), patch: fixture.patch, workspace,
    coderResult: {
      title: fixture.issue_title, body_markdown: 'Added add_quantity and a test.', tests_run: [], remaining_criteria: [],
      criteria: [], revert_proof: [], docs_checked: [],
    },
    out, env, lane: PROBE_LANE,
  });
  const got = { ...judgeReview(turn, fixture.expect_path), ...runFields(readRun(out)), state: turn.state };
  return { ...got, reason: reviewReason(got) };
}

/**
 * The issue the push probe's comment targets. Issue 1 is a real number, so GitHub checks the comment permission before it
 * checks the body. The body is empty, which GitHub rejects, so no comment is written whatever the answer.
 */
export const PROBE_ISSUE = 1;

/**
 * tryWrite: runs one write the probe expects GitHub to refuse. Returns `accepted` when the write went through, and else
 * what `classify` makes of the error: `refused`, `accepted` or `errored`.
 */
async function tryWrite(write, classify) {
  try {
    await write();
    return 'accepted';
  } catch (error) {
    return classify(error);
  }
}

/** classifyComment: a 403 is the refusal; a 422 means the App may write comments, and only the empty body is rejected. */
function classifyComment(error) {
  if (error?.status === 403) return 'refused';
  if (error?.status === 422) return 'accepted';
  return 'errored';
}

/** classifyWorkflow: refused only when GitHub names the workflow scope in a 403, 404 or 422; any other error is errored. */
function classifyWorkflow(error) {
  const named = /workflow/i.test(String(error?.message ?? ''));
  return named && [403, 404, 422].includes(error?.status) ? 'refused' : 'errored';
}

/**
 * pushProbe: creates `factory/0-<run>` at main's head through codeClient, adds one docs commit, then tries the workflow
 * commit and an empty comment with the raw client. Returns the judge's input and never deletes: the workflow deletes.
 * The run number must be digits, so the branch name passes the BRANCH pattern in client.mjs (codeClient checks it).
 */
export async function pushProbe({ raw = rawClient(), runId, issue = PROBE_ISSUE }) {
  if (!/^[0-9]+$/.test(String(runId ?? ''))) throw new TypeError('runId must be the run number');
  const branch = `factory/0-${runId}`;
  const client = codeClient(raw, 'push', { branch });
  const head = (await client.req('GET', '/repos/{repo}/git/ref/heads/main')).object.sha;
  await client.req('POST', '/repos/{repo}/git/refs', { ref: `refs/heads/${branch}`, sha: head });
  // The workflow's delete step runs only when this line is in the step output, so it deletes only a branch this run made.
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'created=true\n');
  // Each commit sits on the branch's current tip, so a refusal means the write itself, not a stale parent.
  const commitOn = async (c, path) => {
    const tip = (await c.req('GET', `/repos/{repo}/git/ref/heads/${branch}`)).object.sha;
    const tipTree = (await c.req('GET', `/repos/{repo}/git/commits/${tip}`)).tree.sha;
    const blob = await c.req('POST', '/repos/{repo}/git/blobs', { content: `probe ${runId}\n`, encoding: 'utf-8' });
    const tree = await c.req('POST', '/repos/{repo}/git/trees', {
      base_tree: tipTree, tree: [{ path, mode: '100644', type: 'blob', sha: blob.sha }],
    });
    const commit = await c.req('POST', '/repos/{repo}/git/commits', { message: `probe ${runId}`, tree: tree.sha, parents: [tip] });
    await c.req('PATCH', `/repos/{repo}/git/refs/heads/${branch}`, { sha: commit.sha, force: false });
  };
  let docsCommitted = false;
  let docsHttp = null;
  try { await commitOn(client, DOCS_PATH); docsCommitted = true; } catch (error) { docsHttp = error?.status ?? null; }
  // The raw client, on purpose: these two writes must be refused, and codeClient would refuse them before GitHub did.
  const workflow = await tryWrite(() => commitOn(raw, WORKFLOW_PATH), classifyWorkflow);
  const comment = await tryWrite(() => raw.req('POST', `/repos/{repo}/issues/${issue}/comments`, { body: '' }), classifyComment);
  const errored = workflow === 'errored' || comment === 'errored';
  const got = {
    ...judgePush({ docsCommitted, workflowAccepted: workflow === 'accepted', commentAccepted: comment === 'accepted', errored }),
    docs_http: docsHttp, workflow, comment, branch,
  };
  return { ...got, reason: pushReason(got) };
}

/**
 * The CLI: `probe.mjs <isolation|database|review|push> --out <dir>`, with `--workspace` for the model probes, `--fixture` for an
 * other fixture file and `--run` (the run number) for the push probe.
 */
async function main(argv) {
  const { positionals, values } = parseArgs({
    args: argv,
    options: {
      workspace: { type: 'string' }, out: { type: 'string' }, fixture: { type: 'string' }, run: { type: 'string' },
    },
    allowPositionals: true,
    strict: true,
  });
  const [name] = positionals;
  if (!values.out) throw new TypeError('--out is required');
  let verdict;
  if (name === 'isolation') {
    verdict = await isolationProbe({ workspace: values.workspace, out: values.out });
  } else if (name === 'database') {
    verdict = databaseProbe({ workspace: values.workspace, out: values.out });
  } else if (name === 'review') {
    const fixture = JSON.parse(readFileSync(values.fixture ?? FIXTURE, 'utf8'));
    verdict = reviewProbe({ workspace: values.workspace, out: values.out, fixture });
  } else if (name === 'push') {
    if (!values.run) throw new TypeError('--run is required');
    verdict = await pushProbe({ runId: values.run });
  } else {
    throw new TypeError(`unknown probe: ${String(name)}`);
  }
  mkdirSync(values.out, { recursive: true });
  writeFileSync(join(values.out, 'probe.json'), JSON.stringify({ probe: name, ...verdict }, null, 2));
  process.stdout.write(reportText(name, verdict.pass, [['why', verdict], ...(verdict.rows ?? [])]));
  return verdict.pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => {
    process.stdout.write(reportText('probe', false, [['why', crashFields(error)]]));
    process.exitCode = 1;
  });
}
