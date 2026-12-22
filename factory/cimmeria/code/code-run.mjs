// R4-09: the model runner. One coder (implementer) or one reviewer run: it checks the lane, builds the prompt from the
// control copy's rules, runs the agent through the executor boundary and writes what it got. It writes no GitHub output;
// a later step reads run.json. The prompt and the transcript never reach a file or the log, nor does a denial's text.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runArgs, extractStructured } from '../../commands/run.mjs';
import { validate } from '../../lib/validate.mjs';
import { failureOf } from '../envelope.mjs';
import { grantModelRun, modelKey, spawnModel } from '../executor.mjs';
import { loadPolicy } from '../policy.mjs';
import { startupRefusal } from '../startup.mjs';
import { denialShape } from '../denials.mjs';
import { codeEnv } from './model-env.mjs';
import { LANE, laneRefusal } from './lane.mjs';
import { implementerPrompt, reviewerPrompt } from './prompt.mjs';

/** The roles a run may take, each with its own output file and schema beside this file. */
const OUTPUT = Object.freeze({ implementer: 'result.json', reviewer: 'review.json' });
const SCHEMA = Object.freeze({ implementer: './schemas/result.json', reviewer: './schemas/review.json' });
const RULES = new URL('../../../plugins/cimmeria-factory/rules/coding.md', import.meta.url);
/** The coder's last check, from this copy of the factory: the workspace's own copy is never named. */
const CHECK_COMMAND = `node "${fileURLToPath(new URL('./check.mjs', import.meta.url))}"`;
const MAX_BUFFER = 256 * 1024 * 1024;
const DETAIL_MAX = 300;

/** The first line of a text, cut to 300 characters: the only part of an error that reaches run.json. */
const firstLine = (text) => String(text ?? '').split('\n')[0].slice(0, DETAIL_MAX);

/** The SHA-256 of bytes, as 64 hex characters. */
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The SHA-256 of a file's bytes, or null when the file cannot be read. */
const hashOf = (path) => {
  try {
    return sha256(readFileSync(path));
  } catch {
    return null;
  }
};

/**
 * toolArgs: the tools a role may use without a prompt. codeEnv turns the CLI's scrub on, and then the CLI ignores
 * --dangerously-skip-permissions: a tool that is not named here is refused, because nobody can answer a prompt. Both
 * roles get Bash, which the scrub runs in a sandbox without the token. The implementer may also edit, in its own workspace
 * only. Never name Read, Edit or Write without a path: that opens every file of the user.
 */
export function toolArgs(role, workspace) {
  if (role !== 'implementer') return ['--allowedTools', 'Bash'];
  // Two slashes at the start mean an absolute path in a permission rule. Edit covers the Write tool too.
  return ['--allowedTools', `Bash,Edit(/${resolve(workspace).replaceAll('\\', '/')}/**)`];
}

/** The input hashes of a run whose role was given none. */
const NO_INPUTS = Object.freeze({ brief: null, patch: null, result: null, feedback: null });

/** Removes the files a run writes, so a file the model planted (or a link at its name) is never read or kept. */
const clearOutputs = (role, out) => {
  // The implementer's changes.patch is written by the collect step after this run, so a copy the model left is removed here.
  const names = role === 'implementer' ? [OUTPUT[role], 'run.json', 'changes.patch'] : [OUTPUT[role], 'run.json'];
  for (const name of names) rmSync(join(out, name), { force: true, recursive: true });
};

/** The detail of a BAD_RESULT. A schema's extra-field error quotes the model's own key, so that case gets a fixed text. */
const schemaDetail = (error) => (error.endsWith(': not allowed') ? 'the result has a field the schema does not allow' : error);

/**
 * runModel: one coder or reviewer run (`feedback` is the last round's, for either role). Returns { state: 'done', result } or { state: 'stop', code, detail }. Writes run.json
 * into `out` on every outcome, and the result file (result.json or review.json) when the model produced a result.
 * `handoffError` is set by the CLI when an input file could not be read; the run then stops as BAD_HANDOFF.
 * `control` (the control copy's root) is not read here: the rules and schemas come from this file's own location.
 * `inputs` holds the SHA-256 of each input file as readHandoff read it; the run.json records it.
 * @param {{ role: 'implementer'|'reviewer', brief: object, feedback?: object|null, patch?: string, coderResult?: object|null,
 *   conflicts?: string[], workspace: string, out: string, env?: object, lane?: object, handoffError?: string|null,
 *   inputs?: object }} input
 */
export function runModel({ role, brief, feedback = null, patch = '', coderResult = null, conflicts = [], workspace, out, env = process.env, lane = LANE, handoffError = null, inputs = NO_INPUTS }) {
  if (!Object.hasOwn(OUTPUT, role)) throw new TypeError(`unknown role: ${role}`);
  const stage = lane.stages[role];
  mkdirSync(out, { recursive: true });
  clearOutputs(role, out);
  const run = {
    role, model: stage.model, effort: stage.effort, duration_ms: null, turns: null, usage: null,
    denials: { count: 0, shapes: [] }, failure: null, state: 'stop', code: null, detail: null, inputs: { ...NO_INPUTS, ...inputs },
  };
  const finish = (state, code = null, detail = null, result = null) => {
    Object.assign(run, { state, code, detail: detail === null ? null : firstLine(detail) });
    // The implementer's result is hashed here, after it is written. The patch does not exist yet: the collect step writes it.
    if (role === 'implementer') run.outputs = { result: hashOf(join(out, OUTPUT[role])) };
    writeFileSync(join(out, 'run.json'), JSON.stringify(run, null, 2));
    return state === 'done' ? { state, result } : { state, code, detail: run.detail };
  };

  if (handoffError) return finish('stop', 'BAD_HANDOFF', handoffError);
  const startup = startupRefusal('run', env);
  if (startup) {
    run.failure = { kind: 'startup', exit: null, api: null };
    return finish('stop', 'MODEL_FAILED', startup);
  }
  const refused = laneRefusal(env, lane);
  if (refused) return finish('stop', refused.code, refused.reason);

  let prompt;
  let schemaText;
  try {
    const rules = readFileSync(RULES, 'utf8');
    const nonce = randomBytes(8).toString('hex');
    prompt = role === 'implementer'
      ? implementerPrompt({ brief, feedback, rules, conflicts, caps: lane.caps, nonce, checkCommand: CHECK_COMMAND })
      : reviewerPrompt({ brief, patch, result: coderResult, rules, nonce, feedback });
    schemaText = readFileSync(new URL(SCHEMA[role], import.meta.url), 'utf8');
  } catch (e) {
    return finish('stop', 'BAD_HANDOFF', e.message);
  }

  const args = [
    ...runArgs(stage.agent, {}, { model: stage.model, effort: stage.effort, 'max-turns': stage.maxTurns }, schemaText),
    ...toolArgs(role, workspace),
  ];
  const key = modelKey(stage.agent, { type: 'issue', number: brief.issue, generation: { id: brief.generation } });
  grantModelRun(key);
  const r = spawnModel(key, args, {
    cwd: workspace, env: codeEnv(env, stage.agent), input: prompt, encoding: 'utf8', maxBuffer: MAX_BUFFER,
    shell: false, allowDenials: true,
  }, loadPolicy(env));
  // The model runs as this user and may have written here; nothing it left is read or kept after this point.
  clearOutputs(role, out);

  // The envelope's counts and timings only; the transcript and the denials' text stay out of every file. Kept before the
  // status checks, so a failed run with a denial or a turn limit still records its counts.
  let output;
  try { output = JSON.parse(String(r.stdout ?? '')); } catch { output = undefined; }
  const final = (Array.isArray(output) ? output.findLast((e) => e?.type === 'result') : output) ?? {};
  const denials = Array.isArray(final.permission_denials) ? final.permission_denials : [];
  Object.assign(run, {
    duration_ms: final.duration_ms ?? null,
    turns: final.num_turns ?? null,
    usage: final.usage ?? null,
    denials: { count: denials.length, shapes: denials.slice(0, 5).map(denialShape) },
  });

  if (r.refused || r.error || r.status !== 0) run.failure = failureOf(r, final);
  if (r.refused || r.error) return finish('stop', 'MODEL_FAILED', r.refused?.reason ?? 'the model did not start');
  if (r.status !== 0) return finish('stop', 'MODEL_FAILED', `the model run exited with status ${r.status}`);

  let result;
  try {
    result = extractStructured(output);
  } catch (e) {
    run.failure = failureOf(r, final);
    return finish('stop', 'MODEL_FAILED', e.message);
  }
  const errors = validate(JSON.parse(schemaText), result);
  if (errors.length) return finish('stop', 'BAD_RESULT', schemaDetail(errors[0]));
  writeFileSync(join(out, OUTPUT[role]), JSON.stringify(result, null, 2));
  if (result.status === 'blocked') return finish('stop', 'MODEL_BLOCKED', 'the model reported status blocked');
  return finish('done', null, null, result);
}

/** The command line of the CLI: `--role`, `--brief`, `--workspace`, `--out` and the optional input files. */
function parseCli(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      role: { type: 'string' }, brief: { type: 'string' }, workspace: { type: 'string' }, out: { type: 'string' },
      feedback: { type: 'string' }, patch: { type: 'string' }, result: { type: 'string' }, conflicts: { type: 'string' },
    },
    strict: true,
  });
  for (const key of ['role', 'brief', 'workspace', 'out']) {
    if (!values[key]) throw new TypeError(`--${key} is required`);
  }
  return values;
}

/** The handoff option names and the runModel keys they fill. */
const HANDOFF = Object.freeze({ brief: 'brief', feedback: 'feedback', patch: 'patch', result: 'coderResult', conflicts: 'conflicts' });

/**
 * readHandoff: the input files the CLI names, as runModel keys, and `inputs`, the SHA-256 of the bytes of each of the
 * four input files that was read. A file that cannot be read or parsed gives back only its option name as `handoffError`:
 * the parser's text quotes the input, so it is never used. Its hash, and any after it, stay null.
 */
export function readHandoff(v) {
  const handoff = {};
  const inputs = { ...NO_INPUTS };
  for (const [option, key] of Object.entries(HANDOFF)) {
    if (v[option] === undefined) continue;
    try {
      const bytes = readFileSync(v[option]);
      const text = bytes.toString('utf8');
      const value = option === 'patch' ? text : JSON.parse(text);
      if (option === 'conflicts' && !Array.isArray(value?.conflicts)) throw new TypeError('no conflicts list');
      if (Object.hasOwn(inputs, option)) inputs[option] = sha256(bytes);
      handoff[key] = option === 'conflicts' ? value.conflicts : value;
    } catch {
      return { handoffError: `could not read --${option}`, inputs };
    }
  }
  return { ...handoff, inputs };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const v = parseCli(process.argv.slice(2));
    const outcome = runModel({ role: v.role, workspace: v.workspace, out: v.out, ...readHandoff(v) });
    console.log(`code-run ${outcome.state}${outcome.code ? ` ${outcome.code}` : ''}`);
  } catch (e) {
    console.error(`factory: code-run: ${firstLine(e.message)}`);
    process.exit(1);
  }
}
